// Recupera gli allegati delle email già importate (prima che esistesse il salvataggio allegati).
// Rilegge i messaggi dalla casella IMAP e salva gli allegati per le email che non ne hanno.
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, supabaseServer } from '@/lib/supabase/server';
import { backfillAttachments } from '@/lib/backfill-attachments';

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
    try {
      results.push(await backfillAttachments(sb, account, days, 400));
    } catch (e: any) {
      results.push({ account: account.email, errore: e?.message ?? String(e) });
    }
  }
  return NextResponse.json({ ok: true, results });
}
