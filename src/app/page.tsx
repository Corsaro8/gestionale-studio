// Dashboard "Oggi" - server component.
// Legge i dati reali da Supabase.

import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { SyncButton } from './sync-button';

export const dynamic = 'force-dynamic';

export default async function OggiPage() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();

  // Contatori dashboard
  const { data: countersRaw } = await sb.rpc('dashboard_oggi');
  const c = countersRaw?.[0] ?? {
    azioni_da_fare: 0,
    scadenze_oggi: 0,
    email_nuove: 0,
    email_con_bozza: 0,
    documenti_da_registrare: 0,
    pec_urgenti: 0,
  };

  // Tasks urgenti (ordinati per urgenza + scadenza)
  const { data: tasks } = await sb
    .from('tasks')
    .select('id, titolo, descrizione, urgenza, scadenza, categoria, email_id, clienti(nome)')
    .in('stato', ['da_fare', 'in_lavorazione'])
    .order('urgenza', { ascending: false })
    .order('scadenza', { ascending: true, nullsFirst: false })
    .limit(10);

  // Prossimi 7 giorni
  const today = new Date();
  const in7days = new Date(today);
  in7days.setDate(today.getDate() + 7);
  const { data: scadenze } = await sb
    .from('scadenze')
    .select('id, titolo, data_scadenza, urgenza, clienti(nome)')
    .eq('completata', false)
    .gte('data_scadenza', today.toISOString().slice(0, 10))
    .lte('data_scadenza', in7days.toISOString().slice(0, 10))
    .order('data_scadenza')
    .limit(10);

  // Promesse da mantenere
  const { data: promesse } = await sb.rpc('promesse_da_mantenere');

  // Ultima sync email (per mostrare quando è stato aggiornato)
  const { data: lastSync } = await sb
    .from('sync_logs')
    .select('ended_at, started_at, emails_fetched, emails_classified, success')
    .order('started_at', { ascending: false })
    .limit(1);
  const ultimaSync = lastSync?.[0]?.ended_at || lastSync?.[0]?.started_at || null;
  const cronInCorso = lastSync?.[0] && !lastSync[0].ended_at;

  const dateStr = today.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Studio" subtitle={`Oggi · ${dateStr}`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="oggi" />
        <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

          <div style={{ marginBottom: 28, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
                Buongiorno{user?.email ? `, ${user.email.split('@')[0]}` : ''}
              </h1>
              <div style={{ fontSize: 14, color: 'var(--t2)' }}>
                Hai <b className="mono">{c.azioni_da_fare}</b> cose importanti oggi.
              </div>
            </div>
            <SyncButton ultimaSync={ultimaSync} inCorso={!!cronInCorso} />
          </div>

          {/* KPI */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
            <Kpi label="Scadenze oggi" value={c.scadenze_oggi} color="var(--red)" />
            <Kpi label="Azioni da fare" value={c.azioni_da_fare} />
            <Kpi label="Email arrivate" value={c.email_nuove} note={`${c.email_con_bozza} con bozza pronta`} noteColor="var(--grn)" />
            <Kpi label="Doc. da registrare" value={c.documenti_da_registrare} />
          </div>

          {/* Promesse da mantenere */}
          {promesse && promesse.length > 0 && (
            <section style={{ marginBottom: 28 }}>
              <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 600 }}>Promesse da mantenere</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {promesse.map((p: any) => (
                  <div key={p.id} className="card" style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10, padding: '14px 18px', borderLeft: `3px solid ${p.giorni_scaduta > 0 ? 'var(--red)' : 'var(--yl)'}` }}>
                    <div style={{ fontSize: 10, color: p.giorni_scaduta > 0 ? 'var(--red)' : 'var(--yl)', background: p.giorni_scaduta > 0 ? 'var(--rbg)' : 'var(--ybg)', padding: '2px 7px', borderRadius: 4, fontWeight: 600, display: 'inline-block', marginBottom: 4 }}>
                      {p.giorni_scaduta > 0 ? `IN RITARDO DI ${p.giorni_scaduta} GG` : 'PROMESSO OGGI'}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{p.promessa}</div>
                    {p.cliente_nome && <div style={{ fontSize: 12, color: 'var(--t2)', marginTop: 3 }}>{p.cliente_nome}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tasks */}
          <section style={{ marginBottom: 28 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 600 }}>Da fare entro oggi</h2>
            {tasks && tasks.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {tasks.map((t: any) => (
                  <Link key={t.id} href={t.email_id ? `/email/${t.email_id}` : '#'} style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10, padding: '14px 18px', borderLeft: `3px solid ${urgenzaColor(t.urgenza)}`, textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 10, color: urgenzaColor(t.urgenza), background: urgenzaBg(t.urgenza), padding: '2px 7px', borderRadius: 4, fontWeight: 600, display: 'inline-block', marginBottom: 4 }}>
                        {t.urgenza?.toUpperCase() || 'MEDIA'}{t.scadenza ? ` · ${formatScadenza(t.scadenza)}` : ''}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{t.titolo}</div>
                      {t.clienti?.nome && <div style={{ fontSize: 12, color: 'var(--t2)', marginTop: 3 }}>{t.clienti.nome}</div>}
                    </div>
                    <button style={{ padding: '7px 14px', background: 'var(--ac)', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 500 }}>Apri</button>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState text="Nessun task aperto. Le email in arrivo genereranno automaticamente task da fare." />
            )}
          </section>

          {/* Scadenze 7gg */}
          <section>
            <h2 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 600 }}>Prossimi 7 giorni</h2>
            {scadenze && scadenze.length > 0 ? (
              <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10 }}>
                {scadenze.map((s: any) => (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderBottom: '1px solid var(--bd)' }}>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--t2)', fontWeight: 600, width: 60 }}>{formatDateShort(s.data_scadenza)}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{s.titolo}</div>
                      {s.clienti?.nome && <div style={{ fontSize: 11, color: 'var(--t3)' }}>{s.clienti.nome}</div>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="Nessuna scadenza nei prossimi 7 giorni." />
            )}
          </section>

        </main>
      </div>
    </div>
  );
}

function Kpi({ label, value, color, note, noteColor }: { label: string; value: number; color?: string; note?: string; noteColor?: string }) {
  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10, padding: '16px 18px' }}>
      <div style={{ fontSize: 11, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>{label}</div>
      <div className="mono" style={{ fontSize: 26, fontWeight: 700, color: color ?? 'var(--text)', lineHeight: 1 }}>{value}</div>
      {note && <div style={{ fontSize: 11, color: noteColor ?? 'var(--t3)', marginTop: 2 }}>{note}</div>}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div style={{ padding: 20, background: 'var(--card)', border: '1px dashed var(--bd)', borderRadius: 10, fontSize: 13, color: 'var(--t2)' }}>{text}</div>
  );
}

function urgenzaColor(u: string | null) {
  if (u === 'alta') return 'var(--red)';
  if (u === 'media') return 'var(--yl)';
  return 'var(--t3)';
}
function urgenzaBg(u: string | null) {
  if (u === 'alta') return 'var(--rbg)';
  if (u === 'media') return 'var(--ybg)';
  return 'var(--sub2)';
}
function formatScadenza(iso: string) {
  const d = new Date(iso);
  const diff = Math.round((d.getTime() - Date.now()) / 86400000);
  if (diff < 0) return `scaduta ${-diff}gg fa`;
  if (diff === 0) return 'oggi';
  if (diff === 1) return 'domani';
  return `${diff} gg`;
}
function formatDateShort(iso: string) {
  const d = new Date(iso);
  const diff = Math.round((d.getTime() - Date.now()) / 86400000);
  if (diff === 0) return 'OGGI';
  if (diff === 1) return 'DOMANI';
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric' }).toUpperCase();
}
