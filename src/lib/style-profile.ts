// Estrae il profilo di stile di un utente dalle sue email inviate.
// Esegue batch analisi con Sonnet.

import Anthropic from '@anthropic-ai/sdk';
import { supabaseAdmin } from './supabase/server';
import type { StyleProfile } from './types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const SYSTEM = `Sei un analista di stile di scrittura email.
Riceverai 20-50 email inviate dalla stessa persona (un commercialista italiano).
Restituisci SOLO un JSON con questa struttura:

{
  "apertura": "<la formula di apertura più usata, es: 'Ciao <nome>,'>",
  "chiusura": "<la formula di chiusura più usata>",
  "firma": "<nome / formula firma>",
  "tono": "<3-5 aggettivi separati da virgola>",
  "lunghezza_media_parole": <intero>,
  "frasi_ricorrenti": ["frase 1", "frase 2", ...],
  "evita": ["cosa NON scrive mai di solito"]
}

Nessun testo prima o dopo il JSON. Massimo 6 frasi ricorrenti.`;

export async function buildStyleProfile(userId: string, accountId: string): Promise<StyleProfile> {
  const sb = supabaseAdmin();

  // Prendi le ultime 50 email inviate
  const { data: sent } = await sb
    .from('emails')
    .select('subject, body_plain')
    .eq('account_id', accountId)
    .eq('direction', 'out')
    .order('sent_at', { ascending: false })
    .limit(50);

  if (!sent || sent.length === 0) {
    throw new Error('Nessuna email inviata trovata per questo account');
  }

  const concatenated = sent
    .map((e, i) => `[Email ${i + 1}] ${e.subject}\n${(e.body_plain || '').slice(0, 1200)}\n---`)
    .join('\n');

  const resp = await anthropic.messages.create({
    model: 'claude-sonnet-5-5',
    max_tokens: 1200,
    system: SYSTEM,
    messages: [{ role: 'user', content: concatenated.slice(0, 50000) }],
  });

  const text = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .replace(/^```json\s*|\s*```$/g, '')
    .trim();

  const profile: StyleProfile = JSON.parse(text);

  // Salva su DB
  await sb.from('style_profile').upsert({
    user_id: userId,
    apertura: profile.apertura,
    chiusura: profile.chiusura,
    firma: profile.firma,
    tono: profile.tono,
    lunghezza_media_parole: profile.lunghezza_media_parole,
    frasi_ricorrenti: profile.frasi_ricorrenti,
    evita: profile.evita,
    profile_json: profile as any,
    email_count_analyzed: sent.length,
    last_analyzed_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  return profile;
}
