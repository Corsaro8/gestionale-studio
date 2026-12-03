// Recupera gli allegati delle email già importate prima che esistesse il salvataggio allegati.
import { fetchNewEmails } from '@/lib/imap-service';
import { saveAttachments } from '@/lib/save-attachments';

export async function backfillAttachments(sb: any, account: any, days = 60, maxMessages = 250) {
  const out = { account: account.email, messaggi: 0, con_allegati: 0, salvati: 0 };
  const msgs = await fetchNewEmails(account, { sinceDays: days, maxMessages });
  out.messaggi = msgs.length;
  for (const m of msgs) {
    if (!m.attachments?.length) continue;
    out.con_allegati++;
    let em: any = null;
    if (m.messageId) ({ data: em } = await sb.from('emails').select('id').eq('account_id', account.id).eq('message_id', m.messageId).maybeSingle());
    if (!em && m.uid) ({ data: em } = await sb.from('emails').select('id').eq('account_id', account.id).eq('uid', m.uid).maybeSingle());
    if (!em) continue;
    const { count } = await sb.from('allegati').select('id', { count: 'exact', head: true }).eq('email_id', em.id);
    if (count) continue;
    out.salvati += await saveAttachments(sb, account.user_id, em.id, m.attachments);
  }
  return out;
}
