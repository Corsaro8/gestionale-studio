// IMAP service: connessione, fetch incrementale, invio via SMTP.
// Usa imapflow (IMAP) e nodemailer (SMTP) + mailparser per il body.

import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import nodemailer from 'nodemailer';
import type { EmailAccount, ParsedEmailBasic } from './types';
import { decryptPassword } from './crypto';

export function buildImapClient(account: EmailAccount): ImapFlow {
  return new ImapFlow({
    host: account.imap_host,
    port: account.imap_port,
    secure: account.encryption === 'ssl',
    auth: {
      user: account.email,
      pass: decryptPassword(account.password_encrypted),
    },
    logger: false,
    tls: { rejectUnauthorized: true },
  });
}

export async function testImapConnection(account: {
  imap_host: string;
  imap_port: number;
  email: string;
  password: string;
  encryption: 'ssl' | 'starttls' | 'none';
}): Promise<{ ok: boolean; error?: string; mailboxes?: string[] }> {
  const client = new ImapFlow({
    host: account.imap_host,
    port: account.imap_port,
    secure: account.encryption === 'ssl',
    auth: { user: account.email, pass: account.password },
    logger: false,
  });
  try {
    await client.connect();
    const list = await client.list();
    const mailboxes: string[] = list.map((box) => box.path);
    await client.logout();
    return { ok: true, mailboxes };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  }
}

// Cartelle da escludere (spam, cestino, bozze, inviate — gestite altrove)
const SKIP_FOLDER_PATTERNS = [
  /\btrash\b/i, /\bcestino\b/i, /\bdeleted\b/i, /\beliminati?\b/i,
  /\bspam\b/i, /\bjunk\b/i, /\bposta indesiderata\b/i,
  /\bdrafts?\b/i, /\bbozze\b/i,
  /\bsent\b/i, /\binviat[ei]\b/i, /\bposta inviata\b/i,
  /\barchive\b/i, /\barchivi[oi]\b/i, // gli archivi li saltiamo, user li ha già letti
];

function shouldSkipFolder(path: string, flags: Set<string>): boolean {
  if (flags.has('\\Noselect') || flags.has('\\NonExistent')) return true;
  if (flags.has('\\Trash') || flags.has('\\Junk') || flags.has('\\Drafts') || flags.has('\\Sent') || flags.has('\\Archive')) return true;
  return SKIP_FOLDER_PATTERNS.some(re => re.test(path));
}

// Fetch delle email da TUTTE le cartelle (esclusi Trash, Sent, Drafts, Spam).
// Dedup via message_id lato DB. UID per-folder non è univoco, quindi usiamo solo la data.
export async function fetchNewEmails(
  account: EmailAccount,
  options: { folder?: string; sinceDays?: number; maxMessages?: number } = {}
): Promise<ParsedEmailBasic[]> {
  const sinceDays = options.sinceDays ?? 30;
  const maxMessages = options.maxMessages ?? 500;

  const since = new Date();
  since.setDate(since.getDate() - sinceDays);

  const client = buildImapClient(account);
  const results: ParsedEmailBasic[] = [];

  await client.connect();
  try {
    // Lista delle cartelle da leggere
    let folders: string[];
    if (options.folder) {
      folders = [options.folder];
    } else {
      const list = await client.list();
      folders = list
        .filter(box => !shouldSkipFolder(box.path, new Set(box.flags as any)))
        .map(box => box.path);
    }

    for (const folder of folders) {
      try {
        const lock = await client.getMailboxLock(folder);
        try {
          const uidsRaw = await client.search({ since }, { uid: true });
          const uids = Array.isArray(uidsRaw) ? uidsRaw : [];
          if (uids.length === 0) continue;
          const toFetch = uids.slice(-maxMessages);

          for await (const msg of client.fetch(toFetch, {
            source: true, uid: true, envelope: true,
          }, { uid: true })) {
            try {
              const parsed = await simpleParser(msg.source as Buffer);
              results.push({
                messageId: parsed.messageId,
                uid: Number(msg.uid),
                subject: parsed.subject ?? '',
                from: parsed.from?.value?.[0]
                  ? { name: parsed.from.value[0].name, address: parsed.from.value[0].address ?? '' }
                  : { address: '' },
                to: (parsed.to && 'value' in parsed.to ? parsed.to.value : []).map((a: any) => a.address).filter(Boolean),
                cc: (parsed.cc && 'value' in parsed.cc ? parsed.cc.value : []).map((a: any) => a.address).filter(Boolean),
                date: parsed.date ?? new Date(),
                bodyPlain: parsed.text ?? '',
                bodyHtml: parsed.html ? String(parsed.html) : '',
                attachments: (parsed.attachments ?? []).map((a) => ({
                  filename: a.filename ?? 'allegato',
                  contentType: a.contentType ?? 'application/octet-stream',
                  size: a.size,
                  content: a.content,
                })),
              });
            } catch (e) {
              console.error(`Parse email error in ${folder}:`, e);
            }
          }
        } finally {
          lock.release();
        }
      } catch (e) {
        console.error(`Errore lettura cartella ${folder}:`, e);
      }
    }
  } finally {
    await client.logout();
  }

  return results;
}

// Fetch delle email INVIATE (per analisi stile e RAG)
export async function fetchSentEmails(
  account: EmailAccount,
  options: { sinceDays?: number; maxMessages?: number } = {}
): Promise<ParsedEmailBasic[]> {
  // Cerchiamo la cartella "Sent" (variante per provider: Sent, Sent Items, Inviata, Posta inviata)
  const client = buildImapClient(account);
  await client.connect();
  let sentFolder = 'INBOX.Sent';
  try {
    const boxes = await client.list();
    for (const box of boxes) {
      const lower = box.path.toLowerCase();
      if (
        lower.includes('sent') ||
        lower.includes('inviat') ||
        lower.includes('posta inviata')
      ) {
        sentFolder = box.path;
        break;
      }
    }
  } catch (e) { /* uso default */ }

  await client.logout();

  return fetchNewEmails(
    { ...account, last_uid_seen: 0 },
    { folder: sentFolder, sinceDays: options.sinceDays ?? 365, maxMessages: options.maxMessages ?? 500 }
  );
}

export async function sendEmail(
  account: EmailAccount,
  args: { to: string; subject: string; body: string; inReplyTo?: string }
): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: account.smtp_host,
    port: account.smtp_port,
    secure: account.smtp_port === 465,
    auth: {
      user: account.email,
      pass: decryptPassword(account.password_encrypted),
    },
  });
  await transporter.sendMail({
    from: account.email,
    to: args.to,
    subject: args.subject,
    text: args.body,
    inReplyTo: args.inReplyTo,
    references: args.inReplyTo,
  });
}
