import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';

export const dynamic = 'force-dynamic';

const COLONNE = [
  { key: 'da_fare', label: 'Da fare', color: 'var(--red)' },
  { key: 'in_lavorazione', label: 'In lavorazione', color: 'var(--yl)' },
  { key: 'in_attesa', label: 'In attesa', color: 'var(--ac)' },
  { key: 'pronto', label: 'Pronto da inviare', color: 'var(--grn)' },
  { key: 'chiuso', label: 'Chiuso', color: 'var(--t3)' },
];

export default async function KanbanPage() {
  const sb = await supabaseServer();
  const { data: tasks } = await sb
    .from('tasks')
    .select('id, titolo, descrizione, stato, urgenza, scadenza, categoria, clienti(nome)')
    .order('scadenza', { ascending: true, nullsFirst: false });

  const byStato: Record<string, any[]> = {};
  for (const col of COLONNE) byStato[col.key] = [];
  for (const t of tasks ?? []) byStato[t.stato]?.push(t);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Scadenze" subtitle={`vista Kanban · ${tasks?.length ?? 0} attivi`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="kanban" />
        <main style={{ flex: 1, padding: 20, display: 'flex', gap: 12, overflowX: 'auto' }}>
          {COLONNE.map((col) => (
            <div key={col.key} style={{ flex: '1 1 0', minWidth: 240, background: 'var(--colbg)', borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 6px 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, background: col.color, borderRadius: 999 }} />
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{col.label}</span>
                  <span className="mono" style={{ fontSize: 11, color: 'var(--t3)' }}>{byStato[col.key].length}</span>
                </div>
              </div>
              {byStato[col.key].map((t: any) => (
                <div key={t.id} style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 8, padding: '12px 14px', borderLeft: `3px solid ${urgenzaColor(t.urgenza)}` }}>
                  <div style={{ fontSize: 10, color: 'var(--t3)', textTransform: 'uppercase', marginBottom: 4 }}>{t.categoria ?? '—'}</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{t.titolo}</div>
                  {t.clienti?.nome && <div style={{ fontSize: 11, color: 'var(--t2)', background: 'var(--sub2)', padding: '2px 7px', borderRadius: 4, display: 'inline-block', marginTop: 6 }}>{t.clienti.nome}</div>}
                  {t.scadenza && <div className="mono" style={{ fontSize: 11, color: 'var(--t3)', marginTop: 4 }}>{new Date(t.scadenza).toLocaleDateString('it-IT')}</div>}
                </div>
              ))}
              {byStato[col.key].length === 0 && (
                <div style={{ fontSize: 12, color: 'var(--t3)', textAlign: 'center', padding: 16 }}>vuoto</div>
              )}
            </div>
          ))}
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
