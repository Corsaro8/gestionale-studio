// Scarica un allegato: genera signed URL Supabase Storage e redirige.
// Protegge l'accesso verificando che l'utente autenticato possegga la email.

import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  // Verifica ownership via join su email → email_account → user
  const { data: allegato } = await sb
    .from('allegati')
    .select('storage_path, filename, emails!inner(account_id, email_accounts!inner(user_id))')
    .eq('id', id)
    .maybeSingle();

  if (!allegato || !allegato.storage_path) {
    return NextResponse.json({ error: 'allegato non trovato o non disponibile' }, { status: 404 });
  }
  const accountOwner = (allegato as any).emails?.email_accounts?.user_id;
  if (accountOwner !== user.id) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  // Signed URL valido 60s, poi redirige
  const { data: signed, error } = await sb.storage
    .from('allegati')
    .createSignedUrl(allegato.storage_path, 60, { download: allegato.filename });

  if (error || !signed) {
    return NextResponse.json({ error: error?.message || 'storage error' }, { status: 500 });
  }
  return NextResponse.redirect(signed.signedUrl);
}
