import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const GIORNI = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

export default async function CalendarioPage({ searchParams }: { searchParams: Promise<{ y?: string; m?: string }> }) {
  const sp = await searchParams;
  const today = new Date();
  const year = sp.y ? parseInt(sp.y, 10) : today.getFullYear();
  const month = sp.m ? parseInt(sp.m, 10) : today.getMonth(); // 0-indexed

  const sb = await supabaseServer();

  // Primo e ultimo giorno del mese visualizzato
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const { data: scadenze } = await sb
    .from('scadenze')
    .select('id, titolo, data_scadenza, urgenza, tipo, importo, email_id, clienti(nome)')
    .gte('data_scadenza', firstDay.toISOString().slice(0, 10))
    .lte('data_scadenza', lastDay.toISOString().slice(0, 10))
    .order('data_scadenza');

  const { data: tasks } = await sb
    .from('tasks')
    .select('id, titolo, scadenza, urgenza, categoria, email_id, clienti(nome)')
    .not('scadenza', 'is', null)
    .in('stato', ['da_fare', 'in_lavorazione', 'in_attesa', 'pronto'])
    .gte('scadenza', firstDay.toISOString())
    .lte('scadenza', new Date(year, month + 1, 1).toISOString());

  // Costruisci la griglia del mese
  const startDayOfWeek = (firstDay.getDay() + 6) % 7; // Monday=0
  const daysInMonth = lastDay.getDate();
  const cells: { date: Date | null; events: any[] }[] = [];

  // Giorni vuoti prima
  for (let i = 0; i < startDayOfWeek; i++) cells.push({ date: null, events: [] });
  // Giorni del mese
  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(year, month, d);
    const dateStr = cellDate.toISOString().slice(0, 10);
    const events = [
      ...(scadenze ?? []).filter((s: any) => s.data_scadenza === dateStr).map((s: any) => ({ ...s, kind: 'scadenza' })),
      ...(tasks ?? []).filter((t: any) => t.scadenza?.slice(0, 10) === dateStr).map((t: any) => ({ ...t, kind: 'task' })),
    ];
    cells.push({ date: cellDate, events });
  }
  // Riempi la fine per completare la settimana
  while (cells.length % 7 !== 0) cells.push({ date: null, events: [] });

  const prevMonth = month === 0 ? { y: year - 1, m: 11 } : { y: year, m: month - 1 };
  const nextMonth = month === 11 ? { y: year + 1, m: 0 } : { y: year, m: month + 1 };
  const isToday = (d: Date) => d.toDateString() === today.toDateString();

  const totalEvents = cells.reduce((acc, c) => acc + c.events.length, 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Agenda" subtitle={`${MESI[month]} ${year} — ${totalEvents} scadenze/task nel mese`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="calendario" />
        <main style={{ flex: 1, padding: '24px 28px', overflowY: 'auto' }}>

          {/* Header navigazione */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Link href={`/calendario?y=${prevMonth.y}&m=${prevMonth.m}`} style={navBtnStyle}>←</Link>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, minWidth: 180 }}>{MESI[month]} {year}</h2>
              <Link href={`/calendario?y=${nextMonth.y}&m=${nextMonth.m}`} style={navBtnStyle}>→</Link>
              <Link href={`/calendario`} style={{ ...navBtnStyle, fontSize: 12, padding: '6px 12px', width: 'auto' }}>Oggi</Link>
            </div>
            <div style={{ fontSize: 11, color: 'var(--t3)', display: 'flex', gap: 14 }}>
              <span><span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--red)', borderRadius: 999, marginRight: 4 }} />scadenze</span>
              <span><span style={{ display: 'inline-block', width: 8, height: 8, background: 'var(--ac)', borderRadius: 999, marginRight: 4 }} />task</span>
            </div>
          </div>

          {/* Giorni della settimana */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, marginBottom: 8 }}>
            {GIORNI.map(g => (
              <div key={g} style={{ textAlign: 'center', fontSize: 11, color: 'var(--t3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '6px 0' }}>{g}</div>
            ))}
          </div>

          {/* Griglia mese */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, background: 'var(--bd)', border: '1px solid var(--bd)', borderRadius: 8, padding: 4 }}>
            {cells.map((cell, i) => (
              <div key={i} style={{
                minHeight: 100,
                background: cell.date ? (isToday(cell.date) ? 'var(--sub)' : 'var(--card)') : 'transparent',
                padding: cell.date ? '6px 8px' : 0,
                borderRadius: 4,
                border: cell.date && isToday(cell.date) ? '2px solid var(--ac)' : '1px solid transparent',
              }}>
                {cell.date && (
                  <>
                    <div style={{
                      fontSize: 12,
                      fontWeight: isToday(cell.date) ? 700 : 500,
                      color: isToday(cell.date) ? 'var(--ac)' : 'var(--t2)',
                      marginBottom: 4,
                    }}>
                      {cell.date.getDate()}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {cell.events.slice(0, 3).map((e: any) => (
                        <Link
                          key={`${e.kind}-${e.id}`}
                          href={e.email_id ? `/email/${e.email_id}` : '/kanban'}
                          style={{
                            fontSize: 10,
                            color: e.kind === 'scadenza' ? 'var(--red)' : 'var(--ac)',
                            background: e.kind === 'scadenza' ? 'var(--rbg)' : 'rgba(30,58,95,0.08)',
                            padding: '2px 5px',
                            borderRadius: 3,
                            textDecoration: 'none',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontWeight: 500,
                            borderLeft: e.urgenza === 'alta' ? '2px solid var(--red)' : undefined,
                          }}
                          title={`${e.titolo}${e.clienti?.nome ? ' — ' + e.clienti.nome : ''}`}
                        >
                          {e.titolo}
                        </Link>
                      ))}
                      {cell.events.length > 3 && (
                        <div style={{ fontSize: 10, color: 'var(--t3)', fontWeight: 500, paddingLeft: 5 }}>
                          +{cell.events.length - 3} altri
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Lista scadenze del mese (sotto) */}
          <h3 style={{ margin: '28px 0 12px', fontSize: 14, fontWeight: 600 }}>Tutte le scadenze di {MESI[month]}</h3>
          {scadenze && scadenze.length > 0 ? (
            <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10 }}>
              {scadenze.map((s: any, i: number) => (
                <Link
                  key={s.id}
                  href={s.email_id ? `/email/${s.email_id}` : '#'}
                  style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderBottom: i < scadenze.length - 1 ? '1px solid var(--bd)' : 'none', textDecoration: 'none', color: 'inherit' }}
                >
                  <div className="mono" style={{ fontSize: 11, fontWeight: 600, width: 60, color: 'var(--t2)' }}>
                    {formatShortDate(s.data_scadenza)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{s.titolo}</div>
                    {s.clienti?.nome && <div style={{ fontSize: 11, color: 'var(--t3)' }}>{s.clienti.nome}</div>}
                  </div>
                  {s.importo && <div className="mono" style={{ fontSize: 12, fontWeight: 600 }}>€ {s.importo}</div>}
                  {s.urgenza === 'alta' && (
                    <span style={{ fontSize: 10, color: 'var(--red)', background: 'var(--rbg)', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>URGENTE</span>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ padding: 40, background: 'var(--card)', border: '1px dashed var(--bd)', borderRadius: 10, textAlign: 'center', fontSize: 13, color: 'var(--t3)' }}>
              Nessuna scadenza in questo mese.
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  width: 32, height: 32, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 6, textDecoration: 'none',
  color: 'var(--text)', fontSize: 14, fontWeight: 500,
};

function formatShortDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric' }).toUpperCase();
}
