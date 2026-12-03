import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { KanbanBoard } from '@/components/kanban-board';

export const dynamic = 'force-dynamic';

export default async function KanbanPage() {
  const sb = await supabaseServer();
  const { data: tasks } = await sb
    .from('tasks')
    .select('id, titolo, stato, urgenza, scadenza, categoria, email_id, importante, closed_at, clienti(nome)')
    .order('scadenza', { ascending: true, nullsFirst: false })
    .limit(500);

  const initial = (tasks ?? []).map((t: any) => ({
    id: t.id, titolo: t.titolo, stato: t.stato, urgenza: t.urgenza, scadenza: t.scadenza,
    categoria: t.categoria, email_id: t.email_id, importante: t.importante, cliente: t.clienti?.nome,
  }));
  const aperte = initial.filter((t) => t.stato !== 'chiuso').length;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Tasks" subtitle={`${aperte} attività aperte · trascina le schede per cambiare stato`} />
      <div style={{ display: 'flex', flex: 1 }}>
        <NavSidebar active="kanban" />
        <main className="pg" style={{ maxWidth: 'none' }}>
          <KanbanBoard initial={initial} />
        </main>
      </div>
    </div>
  );
}
