// Classifier Claude Haiku: data un'email, estrae categoria + cliente + urgenza +
// scadenza estratta + sintesi + azione suggerita.

import Anthropic from '@anthropic-ai/sdk';
import type { Classificazione } from './types';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const SYSTEM_PROMPT = `Sei il classificatore di email di uno studio commercialista italiano.
Leggi l'email e restituisci SOLO un JSON (senza testo intorno) con questa struttura:

{
  "categoria": "pec_enti" | "documenti" | "consulenza" | "scadenza_fiscale" | "amministrazione" | "nuovo_cliente" | "spam" | "altro",
  "urgenza": "alta" | "media" | "bassa",
  "cliente_nome": "<nome ragione sociale o persona, null se non riconoscibile>",
  "cliente_piva": "<P.IVA se presente, null>",
  "sintesi": "<1-2 frasi: cosa chiede/notifica l'email>",
  "azione_suggerita": "<1 frase: cosa deve fare il commercialista>",
  "scadenza_estratta": "<data ISO YYYY-MM-DD se l'email menziona scadenze, null>",
  "importi_estratti": [{"voce": "<es: IRES 2024>", "importo": <numero>}],
  "task_suggerito": {"titolo": "<verbo + oggetto breve>", "scadenza": "<ISO o null>"} | null,
  "risposta_richiesta": true | false,
  "motivazione": "<breve perché hai dato questa categoria>"
}

CATEGORIE:
- pec_enti: PEC da Agenzia Entrate, INPS, INAIL, Camera Commercio, Guardia di Finanza, Equitalia, Comune
- documenti: cliente manda fatture, ricevute, F24 pagati, estratti conto, contratti da registrare
- consulenza: QUALSIASI cliente che chiede qualcosa o aspetta una risposta (domande fiscali, pratiche, chiarimenti, appuntamenti), es. "posso dedurre X?", "quando conviene aprire SRL?"
- scadenza_fiscale: promemoria scadenze fisse (F24, LIPE, dichiarazioni)
- amministrazione: email interne studio, fornitori software, banca, dipendenti
- nuovo_cliente: primo contatto da potenziale cliente
- spam: pubblicità, newsletter, promozioni
- altro: solo se davvero non rientra in nessuna delle precedenti
- Avvisi di mancata consegna (email non recapitata): amministrazione, urgenza media, task 'Verificare indirizzo e reinviare'

URGENZA:
- alta: scadenza entro 7 giorni, PEC AdE con termini, urgenze dichiarate
- media: scadenza 7-30 giorni, cliente che aspetta risposta
- bassa: informativo, scadenze oltre 30 giorni, nessun termine

Estrai scadenze solo se esplicite nell'email. Non inventare. Se dubbio, null.
Importi solo se numerici espliciti. Formato: "4.238,00 EUR" → 4238.00.
Rispondi SOLO con il JSON, zero testo prima o dopo.`;

export async function classifyEmail(args: {
  subject: string;
  from: string;
  bodyPlain: string;
  receivedAt: Date;
  account_tipo: 'imap' | 'pec';
}): Promise<Classificazione> {
  const userMessage = `TIPO CASELLA: ${args.account_tipo}
DA: ${args.from}
OGGETTO: ${args.subject}
DATA: ${args.receivedAt.toISOString()}

CORPO:
${args.bodyPlain.slice(0, 6000)}`;

  const response = await anthropic.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1200,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');

  // Il modello dovrebbe restituire solo JSON; difensiva per eventuali backtick
  const jsonText = text.replace(/^```json\s*|\s*```$/g, '').trim();
  try {
    return JSON.parse(jsonText) as Classificazione;
  } catch (e) {
    console.error('Classifier: JSON parse failed', text);
    // fallback minimo
    return {
      categoria: 'altro',
      urgenza: 'bassa',
      cliente_nome: null,
      cliente_piva: null,
      sintesi: args.subject,
      azione_suggerita: null,
      scadenza_estratta: null,
      importi_estratti: [],
      task_suggerito: null,
      risposta_richiesta: false,
      motivazione: 'Classificazione fallita, fallback',
    };
  }
}
