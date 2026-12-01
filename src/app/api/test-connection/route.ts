// Testa una configurazione IMAP prima di salvarla.

import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { testImapConnection } from '@/lib/imap-service';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await req.json();
  const result = await testImapConnection({
    imap_host: body.imap_host,
    imap_port: body.imap_port,
    email: body.email,
    password: body.password,
    encryption: body.encryption ?? 'ssl',
  });
  return NextResponse.json(result);
}
