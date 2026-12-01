// Genera una bozza di risposta per una email. Chiamato dalla UI.

import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { generateBozza } from '@/lib/claude-bozza';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const emailId = body.email_id as string;
  if (!emailId) return NextResponse.json({ error: 'email_id richiesto' }, { status: 400 });

  try {
    const result = await generateBozza({ emailId, userId: user.id });

    // Salva la bozza
    const { data: bozza, error } = await sb.from('bozze').insert({
      email_id: emailId,
      testo: result.testo,
      modello: result.modello,
      style_chips: result.styleChips,
      fonti_usate: result.fontiUsate,
      stato: 'generata',
    }).select().single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ bozza });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || String(e) }, { status: 500 });
  }
}
