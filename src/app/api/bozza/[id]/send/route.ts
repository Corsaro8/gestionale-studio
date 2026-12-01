import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { sendEmail } from '@/lib/imap-service';

export const runtime = 'nodejs';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const testo = (body.testo as string) || '';

  const { data: bozza } = await sb
    .from('bozze')
    .select('*, emails(*)')
    .eq('id', id)
    .single();
  if (!bozza) return NextResponse.json({ error: 'bozza non trovata' }, { status: 404 });

  const email: any = bozza.emails;
  const { data: account } = await sb
    .from('email_accounts')
    .select('*')
    .eq('id', email.account_id)
    .single();
  if (!account) return NextResponse.json({ error: 'account non trovato' }, { status: 404 });

  const subject = email.subject?.startsWith('Re:') ? email.subject : `Re: ${email.subject}`;
  await sendEmail(account as any, {
    to: email.from_email,
    subject,
    body: testo || bozza.testo,
    inReplyTo: email.message_id,
  });

  await sb.from('bozze').update({
    stato: 'inviata',
    testo_inviato: testo || bozza.testo,
    sent_at: new Date().toISOString(),
    sent_by: user.id,
  }).eq('id', id);

  await sb.from('emails').update({ stato: 'risposto' }).eq('id', email.id);

  return NextResponse.json({ ok: true });
}
