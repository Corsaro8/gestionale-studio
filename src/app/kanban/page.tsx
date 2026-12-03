import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const COLONNE = [
  { key: 'da_fare', label: 'Da fare', color: 'var(--red)', bg: 'var(--rbg)' },
  { key: 'in_lavorazione', label: 'In lavorazione', color: 'var(--yl)', bg: 'var(--ybg)' },
  { key: 'in_attesa', label: 'In attesa', color: 'var(--ac)', bg: 'rgba(30,58,95,0.08)' },
  { key: 'pronto', label: 'Pronto da inviare', color: 'var(--grn, #16a34a)', bg: 'rgba(22,163,74,0.1)' },
  { key: 'chiuso', label: 'Chiuso', color: 'var(--t3)', bg: 'var(--sub2)' },
];

export default async function KanbanPage() {
  const sb = await supabaseServer();
  const { data: tasks } = await sb
    .from('tasks')
    .select('id, titolo, descrizione, stato, urgenza, scadenza, categoria, email_id, created_at, clienti(nome)')
    .order('urgenza', { ascending: false })
    .order('scadenza', { ascending: true, nullsFirst: false });

  const byStato: Record<string, any[]> = {};
  for (const col of COLONNE) byStato[col.key] = [];
  for (const t of tasks ?? []) byStato[t.stato]?.push(t);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Tasks" subtitle={`${tasks?.length ?? 0} attività totali — trascina mentalmente da sinistra a destra`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="kanban" />
        <main style={{ flex: 1, padding: '24px 28px', overflowX: 'auto', background: 'var(--sub)' }}>
          <div style={{ display: 'flex', gap: 16, minHeight: 'calc(100vh - 110px)' }}>
            {COLONNE.map((col) => (
              <div key={col.key} style={{
                flex: '1 1 0',
                minWidth: 260,
                background: 'var(--card)',
                borderRadius: 12,
                padding: '14px 12px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                border: '1px solid var(--bd)',
              }}>
                {/* Header colonna */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 6px 10px', borderBottom: `2px solid ${col.color}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 8, height: 8, background: col.color, borderRadius: 999 }} />
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{col.label}</span>
                  </div>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--t2)', background: col.bg, padding: '2px 8px', borderRadius: 999, fontWeight: 600 }}>
                    {byStato[col.key].length}
                  </span>
                </div>

                {/* Cards */}
                {byStato[col.key].map((t: any) => (
                  <Link
                    key={t.id}
                    href={t.email_id ? `/email/${t.email_id}` : '#'}
                    style={{
                      display: 'block',
                      background: 'var(--sub)',
                      border: '1px solid var(--bd)',
                      borderLeft: `4px solid ${urgenzaColor(t.urgenza)}`,
                      borderRadius: 8,
                      padding: '12px 14px',
                      textDecoration: 'none',
                      color: 'inherit',
                      transition: 'all 0.15s',
                    }}
                  >
                    {t.categoria && (
                      <div style={{ fontSize: 9, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6, fontWeight: 700 }}>
                        {categoriaLabel(t.categoria)}
                      </div>
                    )}
                    <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.4, marginBottom: 8, color: 'var(--text)' }}>
                      {t.titolo}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      {t.clienti?.nome ? (
                        <span style={{ fontSize: 11, color: 'var(--t2)', background: 'var(--sub2)', padding: '3px 8px', borderRadius: 4, fontWeight: 500 }}>
                          {t.clienti.nome}
                        </span>
                      ) : <span />}
                      {t.scadenza && (
                        <span className="mono" style={{ fontSize: 10, color: scadenzaColor(t.scadenza), fontWeight: 600 }}>
                          {formatScadenza(t.scadenza)}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}

                {byStato[col.key].length === 0 && (
                  <div style={{ fontSize: 12, color: 'var(--t3)', textAlign: 'center', padding: '24px 8px', fontStyle: 'italic' }}>
                    nessuno
                  </div>
                )}
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

function urgenzaColor(u: string | null) {
  if (u === 'alta') return 'var(--red)';
  if (u === 'media') return 'var(--yl)';
  return 'var(--t3)';
}
function scadenzaColor(iso: string) {
  const diff = Math.round((new Date(iso).getTime() - Date.now()) / 86400000);
  if (diff < 0) return 'var(--red)';
  if (diff <= 2) return 'var(--yl)';
  return 'var(--t2)';
}
function formatScadenza(iso: string) {
  const d = new Date(iso);
  const diff = Math.round((d.getTime() - Date.now()) / 86400000);
  if (diff < 0) return `-${-diff}gg`;
  if (diff === 0) return 'OGGI';
  if (diff === 1) return 'DOMANI';
  if (diff <= 7) return `+${diff}gg`;
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
}
function categoriaLabel(c: string) {
  const map: Record<string, string> = {
    pec_enti: 'PEC / Enti',
    documenti: 'Documenti',
    consulenza: 'Consulenza',
    scadenza_fiscale: 'Scadenza fiscale',
    amministrazione: 'Amministrazione',
    nuovo_cliente: 'Nuovo cliente',
  };
  return map[c] ?? c;
}
