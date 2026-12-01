// Trigger manuale della sincronizzazione email dall'UI.
// L'utente autenticato chiama questo endpoint → internamente invoca la stessa
// logica del cron per gli account attivi (IMAP + PEC).

import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET non configurato' }, { status: 500 });
  }

  // Determina l'origin dell'app
  const origin = req.nextUrl.origin;

  // Chiama entrambi i cron (IMAP + PEC) in parallelo
  const results = await Promise.allSettled([
    fetch(`${origin}/api/cron/fetch-emails?kind=imap`, {
      headers: { Authorization: `Bearer ${cronSecret}` },
    }).then((r) => r.json()),
    fetch(`${origin}/api/cron/fetch-emails?kind=pec`, {
      headers: { Authorization: `Bearer ${cronSecret}` },
    }).then((r) => r.json()),
  ]);

  const imap = results[0].status === 'fulfilled' ? results[0].value : { error: (results[0] as any).reason?.message };
  const pec = results[1].status === 'fulfilled' ? results[1].value : { error: (results[1] as any).reason?.message };

  const totalFetched =
    (imap.results?.reduce((acc: number, r: any) => acc + (r.fetched ?? 0), 0) ?? 0) +
    (pec.results?.reduce((acc: number, r: any) => acc + (r.fetched ?? 0), 0) ?? 0);
  const totalClassified =
    (imap.results?.reduce((acc: number, r: any) => acc + (r.classified ?? 0), 0) ?? 0) +
    (pec.results?.reduce((acc: number, r: any) => acc + (r.classified ?? 0), 0) ?? 0);

  return NextResponse.json({
    ok: true,
    fetched: totalFetched,
    classified: totalClassified,
    imap,
    pec,
  });
}
