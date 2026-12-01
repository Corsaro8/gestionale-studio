// Estrae promesse dalle email in uscita ("ti mando entro X", "ti richiamo domani").
// Haiku: veloce, economico, ok per questo task.

import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const SYSTEM = `Leggi un'email INVIATA da un commercialista. Estrai le PROMESSE di azione
futura che fa al destinatario. Una promessa ha un verbo di azione ("ti mando",
"ti chiamo", "ti faccio sapere", "ti invio") e spesso una scadenza esplicita o
implicita. Restituisci SOLO un JSON:

{
  "promesse": [
    {"testo": "<citazione breve>", "scadenza_stimata": "<ISO datetime o null>"}
  ]
}

Se nessuna promessa chiara, restituisci {"promesse": []}.
Niente testo prima o dopo il JSON.`;

export async function extractPromesse(args: {
  subject: string;
  bodyPlain: string;
  sentAt: Date;
}): Promise<{ testo: string; scadenza_stimata: string | null }[]> {
  const sentAt = args.sentAt.toISOString();
  const resp = await anthropic.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 500,
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `DATA INVIO: ${sentAt}\nOGGETTO: ${args.subject}\n\n${args.bodyPlain.slice(0, 3000)}`,
    }],
  });
  const text = resp.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text).join('').replace(/^```json\s*|\s*```$/g, '').trim();
  try {
    const parsed = JSON.parse(text);
    return parsed.promesse ?? [];
  } catch { return []; }
}
