// Generatore di bozze di risposta Claude Sonnet con RAG:
// retrieve email passate simili scritte dall'utente, estrae profilo stile,
// genera bozza nel suo tono.

import Anthropic from '@anthropic-ai/sdk';
import { supabaseAdmin } from './supabase/server';
import type { StyleProfile } from './types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

interface GenerateBozzaArgs {
  emailId: string;
  userId: string;
}

interface BozzaResult {
  testo: string;
  modello: string;
  styleChips: string[];
  fontiUsate: string[];
}

export async function generateBozza(args: GenerateBozzaArgs): Promise<BozzaResult> {
  const sb = supabaseAdmin();

  // 1. Carica l'email da rispondere
  const { data: email, error } = await sb
    .from('emails')
    .select('subject, from_name, from_email, body_plain, cliente_id, clienti(nome)')
    .eq('id', args.emailId)
    .single();
  if (error || !email) throw new Error('Email non trovata');

  // 2. Carica il profilo stile dell'utente
  const { data: styleRow } = await sb
    .from('style_profile')
    .select('profile_json, email_count_analyzed')
    .eq('user_id', args.userId)
    .maybeSingle();
  const style: StyleProfile = styleRow?.profile_json ?? {
    apertura: 'Buongiorno,',
    chiusura: 'Cordiali saluti,',
    firma: '',
    tono: 'cordiale e professionale',
    lunghezza_media_parole: 60,
    frasi_ricorrenti: [],
    evita: [],
  };
  const emailsAnalyzed = styleRow?.email_count_analyzed ?? 0;

  // 3. RAG: recupera 10 email passate simili inviate dall'utente
  const searchText = `${email.subject} ${email.body_plain?.slice(0, 500) ?? ''}`;
  const { data: similar } = await sb.rpc('search_sent_emails_similar', {
    query_text: searchText,
    from_user: args.userId,
    limit_n: 10,
  });
  const examples = similar ?? [];

  // 4. Costruisci il prompt
  const stylePart = `PROFILO DI STILE DELL'UTENTE (impara da ${emailsAnalyzed} email passate):
- Apertura tipica: "${style.apertura}"
- Chiusura tipica: "${style.chiusura}"
- Firma: "${style.firma}"
- Tono: ${style.tono}
- Lunghezza media: ${style.lunghezza_media_parole} parole
- Frasi che usa spesso: ${style.frasi_ricorrenti.join(' / ') || '(nessuna estratta)'}
- Da evitare: ${style.evita.join(' / ') || '(nessuna)'}`;

  const examplesPart = examples.length > 0
    ? `ESEMPI DI RISPOSTE PASSATE DELL'UTENTE SU TEMI SIMILI:\n\n` +
      examples.slice(0, 5).map((e: any, i: number) =>
        `[Esempio ${i + 1}] Oggetto: "${e.subject}"\n${(e.body_plain || '').slice(0, 800)}\n---`
      ).join('\n')
    : '(Nessun esempio simile trovato nelle email passate)';

  const emailCliente = `EMAIL DA RISPONDERE ORA:
Da: ${email.from_name || ''} <${email.from_email}>
${(email as any).clienti?.nome ? `Cliente: ${(email as any).clienti.nome}` : ''}
Oggetto: ${email.subject}

${email.body_plain?.slice(0, 4000) ?? ''}`;

  const systemPrompt = `Sei un assistente che scrive bozze di risposta a nome di un commercialista italiano.
Imita il suo stile, non inventare ricorrenze. Sei breve, concreto, operativo.
Se la domanda del cliente è tecnica, dai la risposta corretta per la normativa italiana vigente, in forma semplice.
Se mancano informazioni per rispondere con precisione, chiedi chiaramente le cose che servono.
Non usare mai formule da bot ("sono lieto di", "a vostra disposizione").
Non inserire disclaimer, non chiudere con offerte commerciali.
Restituisci SOLO il corpo email, niente oggetto, niente spiegazioni, niente markdown.`;

  const userPrompt = `${stylePart}\n\n${examplesPart}\n\n${emailCliente}\n\nScrivi la bozza di risposta, nel tono del profilo. Massimo ${style.lunghezza_media_parole + 30} parole.`;

  const resp = await anthropic.messages.create({
    model: 'claude-sonnet-5-5',
    max_tokens: 900,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  });

  const testo = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();

  // Chips descrittivi dello stile
  const chips: string[] = [];
  if (style.tono) chips.push(style.tono.split(',')[0].trim());
  if (style.firma) chips.push(`firma "${style.firma.split(/[,\n]/)[0].trim()}"`);
  if (testo.toLowerCase().includes('fammi') || testo.toLowerCase().includes('mandami')) {
    chips.push('chiude con azione');
  }

  const fonti: string[] = [];
  if (examples.length > 0) fonti.push(`${examples.length} risposte simili passate`);
  if (emailsAnalyzed > 0) fonti.push(`profilo stile da ${emailsAnalyzed} email`);

  return {
    testo,
    modello: 'claude-sonnet-5-5',
    styleChips: chips,
    fontiUsate: fonti,
  };
}
