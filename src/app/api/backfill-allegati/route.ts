// Recupera gli allegati delle email già importate (prima che esistesse il salvataggio allegati).
// Rilegge i messaggi dalla casella IMAP e salva gli allegati per le email che non ne hanno.
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import { fetchNewEmails } from '@/lib/imap-service';
import { saveAttachments } from '@/lib/save-attachments';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  // Accesso: timer con CRON_SECRET, oppure utente collegato (solo le sue caselle; admin = tutte)
  let onlyUser: string | null = null;
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    const us = await supabaseServer();
    const { data: { user } } = await us.auth.getUser();
    if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
    const { data: prof } = await us.from('profili_utente').select('ruolo').eq('id', user.id).maybeSingle();
    if (prof?.ruolo !== 'admin') onlyUser = user.id;
  }
  const sb = supabaseAdmin();
  const days = Number(req.nextUrl.searchParams.get('days') ?? 30);
  const accountId = req.nextUrl.searchParams.get('account');

  let q = sb.from('email_accounts').select('*').eq('attivo', true);
  if (accountId) q = q.eq('id', accountId);
  if (onlyUser) q = q.eq('user_id', onlyUser);
  const { data: accounts } = await q;

  const results: any[] = [];
  for (const account of accounts ?? []) {
    const out = { account: account.email, messaggi: 0, con_allegati: 0, salvati: 0, errore: null as string | null };
    try {
      const msgs = await fetchNewEmails(account as any, { sinceDays: days, maxMessages: 400 });
      out.messaggi = msgs.length;
      for (const m of msgs) {
        if (!m.attachments?.length) continue;
        out.con_allegati++;
        let { data: em } = m.messageId
          ? await sb.from('emails').select('id').eq('account_id', account.id).eq('message_id', m.messageId).maybeSingle()
          : { data: null };
        if (!em && m.uid) ({ data: em } = await sb.from('emails').select('id').eq('account_id', account.id).eq('uid', m.uid).maybeSingle());
        if (!em) continue;
        const { count } = await sb.from('allegati').select('id', { count: 'exact', head: true }).eq('email_id', em.id);
        if (count) continue;
        out.salvati += await saveAttachments(sb, account.user_id, em.id, m.attachments);
      }
    } catch (e: any) {
      out.errore = e?.message ?? String(e);
    }
    results.push(out);
  }
  return NextResponse.json({ ok: true, results });
}
