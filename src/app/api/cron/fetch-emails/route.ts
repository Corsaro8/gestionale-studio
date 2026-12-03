// Cron job: chiamato da Vercel ogni 5 min (IMAP) o ogni 2 min (PEC).
// Fetch delle email nuove, classificazione con Claude, salvataggio su Supabase.
// Autenticato via CRON_SECRET nell'header Authorization.

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';
import { fetchNewEmails } from '@/lib/imap-service';
import { classifyEmail } from '@/lib/claude-classifier';
import { extractPromesse } from '@/lib/promesse-extractor';
import { saveAttachments } from '@/lib/save-attachments';
import { backfillAttachments } from '@/lib/backfill-attachments';
import type { EmailAccount } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function GET(req: NextRequest) {
  // Auth
  const auth = req.headers.get('authorization');
  const vercelCron = req.headers.get('x-vercel-cron');
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (auth !== expected && !vercelCron) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const kind = (req.nextUrl.searchParams.get('kind') ?? 'imap') as 'imap' | 'pec';
  const sb = supabaseAdmin();

  const { data: accounts, error: accErr } = await sb
    .from('email_accounts')
    .select('*')
    .eq('tipo', kind)
    .eq('attivo', true);

  if (accErr) return NextResponse.json({ error: accErr.message }, { status: 500 });

  const results: any[] = [];
  for (const account of accounts ?? []) {
    let logId: string | undefined;
    try {
      const logRes = await sb.from('sync_logs').insert({
        account_id: account.id,
        started_at: new Date().toISOString(),
      }).select('id').single();
      logId = logRes.data?.id;

      const emails = await fetchNewEmails(account as EmailAccount, {
        sinceDays: account.historical_import_done ? 1 : 30,
        maxMessages: 100,
      });

      let classified = 0;
      let maxUid = account.last_uid_seen ?? 0;

      for (const parsed of emails) {
        try {
          maxUid = Math.max(maxUid, parsed.uid);

          // Determina direction dal from/to
          const isOutgoing = parsed.from.address?.toLowerCase() === account.email.toLowerCase();

          // Dedup manuale (il partial unique index su message_id non funziona con PostgREST onConflict).
          // Controllo prima message_id, poi (account_id, uid) come fallback.
          if (parsed.messageId) {
            const { data: dup } = await sb
              .from('emails')
              .select('id')
              .eq('message_id', parsed.messageId)
              .maybeSingle();
            if (dup) continue;
          }
          const { data: dupByUid } = await sb
            .from('emails')
            .select('id')
            .eq('account_id', account.id)
            .eq('uid', parsed.uid)
            .maybeSingle();
          if (dupByUid) continue;

          // Insert email
          const { data: inserted, error: insertErr } = await sb
            .from('emails')
            .insert({
              account_id: account.id,
              message_id: parsed.messageId || null,
              uid: parsed.uid,
              subject: parsed.subject,
              from_name: parsed.from.name,
              from_email: parsed.from.address,
              to_emails: parsed.to,
              cc_emails: parsed.cc,
              sent_at: parsed.date.toISOString(),
              received_at: new Date().toISOString(),
              body_plain: parsed.bodyPlain.slice(0, 50000),
              body_html: parsed.bodyHtml.slice(0, 200000),
              direction: isOutgoing ? 'out' : 'in',
              stato: 'nuovo',
            })
            .select('id')
            .single();

          if (insertErr) {
            console.error(`Errore insert email UID=${parsed.uid}:`, insertErr);
            continue;
          }
          if (!inserted) continue;

          // Allegati utili (PDF, Office, immagini grandi; niente firme PEC)
          await saveAttachments(sb, account.user_id, inserted.id, parsed.attachments ?? []);

          // Associa cliente via email mittente
          if (!isOutgoing) {
            const { data: cliente } = await sb.rpc('trova_cliente_da_email', {
              email_mittente: parsed.from.address,
            });
            if (cliente) {
              await sb.from('emails').update({ cliente_id: cliente }).eq('id', inserted.id);
            }
          }

          // Conferme di consegna/lettura: niente AI, archiviate subito
          const isRicevuta = !isOutgoing && /^(successful mail delivery report|recapitato:|letto:|read:|delivered:)/i.test(parsed.subject || '');
          if (isRicevuta) {
            await sb.from('emails').update({ categoria: 'ricevute', letta: true, urgenza: 'bassa' }).eq('id', inserted.id);
          }

          // Classificazione SOLO email entranti
          if (!isOutgoing && !isRicevuta) {
            const cls = await classifyEmail({
              subject: parsed.subject,
              from: `${parsed.from.name || ''} <${parsed.from.address}>`,
              bodyPlain: parsed.bodyPlain,
              receivedAt: parsed.date,
              account_tipo: account.tipo,
            });

            await sb.from('emails').update({
              categoria: cls.categoria,
              urgenza: cls.urgenza,
              sintesi: cls.sintesi,
              azione_suggerita: cls.azione_suggerita,
              classification_raw: cls as any,
              classified_at: new Date().toISOString(),
              classified_by_model: 'claude-haiku-5-5',
            }).eq('id', inserted.id);

            // Task suggerito
            if (cls.task_suggerito) {
              await sb.from('tasks').insert({
                titolo: cls.task_suggerito.titolo,
                email_id: inserted.id,
                scadenza: cls.task_suggerito.scadenza,
                urgenza: cls.urgenza,
                stato: 'da_fare',
                created_by: account.user_id,
                assigned_to: account.user_id,
              });
            }

            // Scadenza estratta
            if (cls.scadenza_estratta) {
              await sb.from('scadenze').insert({
                titolo: cls.sintesi.slice(0, 120),
                email_id: inserted.id,
                data_scadenza: cls.scadenza_estratta,
                tipo: account.tipo === 'pec' ? 'pec_scadenza' : 'altro',
                urgenza: cls.urgenza,
              });
            }

            classified++;
          }

          // Email in uscita: estrai promesse
          if (isOutgoing) {
            const promesse = await extractPromesse({
              subject: parsed.subject,
              bodyPlain: parsed.bodyPlain,
              sentAt: parsed.date,
            });
            for (const p of promesse) {
              await sb.from('promesse_in_uscita').insert({
                email_id: inserted.id,
                promessa: p.testo,
                scadenza_stimata: p.scadenza_stimata,
              });
            }
          }
        } catch (e) {
          console.error('Errore processando email', e);
        }
      }

      // Aggiorna ultimo UID visto e last_sync
      await sb.from('email_accounts').update({
        last_uid_seen: maxUid,
        last_sync_at: new Date().toISOString(),
        historical_import_done: true,
      }).eq('id', account.id);

      if (logId) {
        await sb.from('sync_logs').update({
          ended_at: new Date().toISOString(),
          emails_fetched: emails.length,
          emails_classified: classified,
          success: true,
        }).eq('id', logId);
      }

      // Una sola volta per casella: recupera gli allegati delle email importate prima del salvataggio allegati
      let allegatiRecuperati: any = null;
      if (!account.allegati_recuperati) {
        await sb.from('email_accounts').update({ allegati_recuperati: true }).eq('id', account.id);
        try {
          allegatiRecuperati = await backfillAttachments(sb, account, 60, 250);
        } catch (e: any) {
          console.error('Recupero allegati fallito', account.email, e);
          allegatiRecuperati = { errore: e?.message ?? String(e) };
        }
      }

      results.push({
        account: account.email,
        fetched: emails.length,
        classified,
        allegatiRecuperati,
      });
    } catch (e: any) {
      console.error('Sync account error', account.email, e);
      const errMsg = e?.message || String(e);
      // Chiudi il log anche in caso di errore, altrimenti resta orfano (ended_at null)
      if (logId) {
        await sb.from('sync_logs').update({
          ended_at: new Date().toISOString(),
          success: false,
          error_message: errMsg.slice(0, 500),
        }).eq('id', logId);
      }
      results.push({ account: account.email, error: errMsg });
    }
  }

  return NextResponse.json({ ok: true, kind, results });
}
