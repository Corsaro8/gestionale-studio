// Dashboard "Oggi"
import Link from 'next/link';
import { Flame, ListChecks, Mail, Star, TriangleAlert } from 'lucide-react';
import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { TaskRow, type TaskView } from '@/components/task-row';
import { CalendarStrip, type CalEvent } from '@/components/calendar-strip';
import { SyncButton } from './sync-button';

export const dynamic = 'force-dynamic';

const TZ = 'Europe/Rome';
const CAT: Record<string, string> = {
  pec_enti: 'PEC / Enti', documenti: 'Documenti', consulenza: 'Consulenza', scadenza_fiscale: 'Scadenza fiscale',
  amministrazione: 'Amministrazione', nuovo_cliente: 'Nuovo cliente', altro: 'Altro',
};
const CTA: Record<string, string> = {
  pec_enti: 'Apri', scadenza_fiscale: 'Rivedi', consulenza: 'Rispondi', nuovo_cliente: 'Rispondi', documenti: 'Registra',
};

function romeIso(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
function daysFrom(todayIso: string, other: string) {
  return Math.round((new Date(other.slice(0, 10) + 'T12:00:00').getTime() - new Date(todayIso + 'T12:00:00').getTime()) / 86400000);
}

export default async function OggiPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = 'all' } = await searchParams;
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const todayIso = romeIso();
  const in5 = new Date(todayIso + 'T12:00:00'); in5.setDate(in5.getDate() + 5);
  const from = new Date(todayIso + 'T12:00:00'); from.setDate(from.getDate() - 14);
  const to = new Date(todayIso + 'T12:00:00'); to.setDate(to.getDate() + 90);

  const [{ data: profilo }, { data: openTasks }, { data: doneTasks }, { count: unread }, { count: starredEmails }, { data: scadenze }, { data: lastSync }] = await Promise.all([
    user ? sb.from('profili_utente').select('nome').eq('id', user.id).maybeSingle() : Promise.resolve({ data: null } as any),
    sb.from('tasks').select('id, titolo, urgenza, scadenza, categoria, email_id, importante, stato, created_at, clienti(nome), emails(from_name, from_email, received_at)')
      .in('stato', ['da_fare', 'in_lavorazione', 'in_attesa', 'pronto']).order('scadenza', { ascending: true, nullsFirst: false }).limit(200),
    sb.from('tasks').select('id, titolo, urgenza, scadenza, categoria, email_id, importante, stato, created_at, closed_at, clienti(nome), emails(from_name, from_email, received_at)')
      .eq('stato', 'chiuso').order('closed_at', { ascending: false }).limit(20),
    sb.from('emails').select('id', { count: 'exact', head: true }).eq('letta', false).eq('direction', 'in').or('categoria.is.null,categoria.not.in.(spam,ricevute)'),
    sb.from('emails').select('id', { count: 'exact', head: true }).eq('importante', true),
    sb.from('scadenze').select('id, titolo, data_scadenza, urgenza, tipo, importo, email_id, completata, clienti(nome)')
      .gte('data_scadenza', from.toISOString().slice(0, 10)).lte('data_scadenza', to.toISOString().slice(0, 10)).order('data_scadenza'),
    sb.from('sync_logs').select('ended_at, started_at').order('started_at', { ascending: false }).limit(1),
  ]);

  const tasks = openTasks ?? [];
  const isUrgent = (t: any) => t.urgenza === 'alta' || (t.scadenza && daysFrom(todayIso, t.scadenza) <= 5);
  const urgent = tasks.filter(isUrgent);
  const starredTasks = tasks.filter((t: any) => t.importante);

  // Ordine: urgenti prima, poi importanti, poi per scadenza
  const rank = (t: any) => (isUrgent(t) ? 0 : t.importante ? 1 : 2);
  const sorted = [...tasks].sort((a: any, b: any) => rank(a) - rank(b));
  const list = f === 'urg' ? urgent : f === 'star' ? starredTasks : f === 'done' ? (doneTasks ?? []) : sorted;

  const toView = (t: any): TaskView => {
    const badges: TaskView['badges'] = [];
    if (t.scadenza) {
      const d = daysFrom(todayIso, t.scadenza);
      if (d < 0) badges.push({ tone: 'red', icon: 'flame', text: `Scaduta da ${-d} gg` });
      else if (d === 0) badges.push({ tone: 'yel', icon: 'flame', text: 'Oggi' });
      else if (d <= 5) badges.push({ tone: 'red', icon: 'flame', text: `Scade in ${d} gg` });
      else badges.push({ tone: 'gray', text: `Entro ${new Date(t.scadenza).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}` });
    } else if (['consulenza', 'nuovo_cliente'].includes(t.categoria) && t.emails?.received_at) {
      const age = -daysFrom(todayIso, t.emails.received_at);
      if (age >= 2) badges.push({ tone: 'red', icon: 'clock', text: `Senza risposta da ${age} gg` });
    }
    if (t.urgenza === 'alta' && !badges.some((b) => b.tone === 'red')) badges.push({ tone: 'red', text: 'Urgente' });
    if (t.categoria && CAT[t.categoria]) badges.push({ tone: 'gray', text: CAT[t.categoria] });
    if (t.stato === 'chiuso') badges.unshift({ tone: 'grn', text: 'Fatto' });
    const meta = [t.clienti?.nome, t.emails?.from_name || t.emails?.from_email].filter(Boolean).join(' · ');
    return {
      id: t.id, titolo: t.titolo, meta, href: t.email_id ? `/email/${t.email_id}` : '/kanban',
      badges, done: t.stato === 'chiuso', star: !!t.importante, cta: CTA[t.categoria] ?? 'Apri',
    };
  };

  // Notifica principale: la scadenza aperta più vicina entro 5 giorni
  const openScad = (scadenze ?? []).filter((s: any) => !s.completata && daysFrom(todayIso, s.data_scadenza) <= 5 && daysFrom(todayIso, s.data_scadenza) >= -3);
  const top = openScad[0];
  const topTask = !top ? urgent.find((t: any) => t.scadenza) : null;

  // Eventi calendario
  const events: CalEvent[] = [
    ...(scadenze ?? []).filter((s: any) => !s.completata).map((s: any) => ({
      date: s.data_scadenza, titolo: s.titolo,
      sub: [s.clienti?.nome, s.importo ? `€ ${Number(s.importo).toLocaleString('it-IT')}` : null].filter(Boolean).join(' · '),
      color: s.urgenza === 'alta' || s.tipo === 'fiscale_fissa' ? 'var(--red)' : 'var(--ac)',
      href: s.email_id ? `/email/${s.email_id}` : '/calendario',
    })),
    ...tasks.filter((t: any) => t.scadenza).map((t: any) => ({
      date: romeIso(new Date(t.scadenza)), titolo: t.titolo,
      ora: new Date(t.scadenza).toLocaleTimeString('it-IT', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).replace('00:00', ''),
      sub: t.clienti?.nome ?? undefined, color: 'var(--yl)', href: t.email_id ? `/email/${t.email_id}` : '/kanban',
    })),
  ];

  const hour = Number(new Intl.DateTimeFormat('it-IT', { timeZone: TZ, hour: 'numeric', hour12: false }).format(new Date()));
  const saluto = hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const rawName = profilo?.nome || (user?.email ?? '').split(/[@.]/)[0];
  const nome = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const dateStr = new Date().toLocaleDateString('it-IT', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
  const ultimaSync = lastSync?.[0]?.ended_at || lastSync?.[0]?.started_at || null;

  const chip = (k: string, label: string) => <Link href={k === 'all' ? '/' : `/?f=${k}`} className={`chip ${f === k ? 'on' : ''}`} scroll={false}>{label}</Link>;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Oggi" subtitle={dateStr} />
      <div style={{ display: 'flex', flex: 1 }}>
        <NavSidebar active="oggi" />
        <main className="pg">

          {(top || topTask) && (
            <Link className="notice" href={top ? (top.email_id ? `/email/${top.email_id}` : '/calendario') : (topTask.email_id ? `/email/${topTask.email_id}` : '/kanban')}>
              <TriangleAlert size={20} color="var(--red)" style={{ marginTop: 1, flexShrink: 0 }} />
              <div>
                <div className="nt">
                  {top ? (() => { const d = daysFrom(todayIso, top.data_scadenza); return d < 0 ? `Scadenza passata da ${-d} giorni` : d === 0 ? 'Scadenza oggi' : `Scadenza fra ${d} giorni`; })() : 'Attività urgente in scadenza'}
                </div>
                <div className="ns">{top ? `${top.titolo}${top.clienti?.nome ? ' — ' + top.clienti.nome : ''}${top.importo ? ' · € ' + Number(top.importo).toLocaleString('it-IT') : ''}` : topTask.titolo}</div>
              </div>
            </Link>
          )}

          <div className="pg-h">
            <div>
              <h1>{saluto}, {nome}</h1>
              <div className="lead">
                {tasks.length === 0 ? 'Niente in sospeso. Le nuove email creeranno da sole le cose da fare.' :
                  <>Hai <b>{tasks.length}</b> cose da fare{urgent.length > 0 && <> — <b>{urgent.length}</b> urgenti</>}.</>}
              </div>
            </div>
            <SyncButton ultimaSync={ultimaSync} />
          </div>

          <div className="kpis">
            <Link href="/?f=urg" scroll={false} className={`kpi ${f === 'urg' ? 'sel' : ''}`}>
              <div className="kpi-r"><span className="kpi-l">Urgenti</span><span className="kpi-i t-red"><Flame size={17} /></span></div>
              <div className="kpi-v">{urgent.length}</div><div className="kpi-n">scadono entro 5 giorni</div>
            </Link>
            <Link href="/" scroll={false} className={`kpi ${f === 'all' ? 'sel' : ''}`}>
              <div className="kpi-r"><span className="kpi-l">Da fare</span><span className="kpi-i t-blu"><ListChecks size={17} /></span></div>
              <div className="kpi-v">{tasks.length}</div><div className="kpi-n">attività aperte</div>
            </Link>
            <Link href="/email?f=unread" className="kpi">
              <div className="kpi-r"><span className="kpi-l">Email non lette</span><span className="kpi-i t-yel"><Mail size={17} /></span></div>
              <div className="kpi-v">{unread ?? 0}</div><div className="kpi-n">tocca per leggerle</div>
            </Link>
            <Link href="/?f=star" scroll={false} className={`kpi ${f === 'star' ? 'sel' : ''}`}>
              <div className="kpi-r"><span className="kpi-l">Importanti</span><span className="kpi-i t-grn"><Star size={17} /></span></div>
              <div className="kpi-v">{starredTasks.length + (starredEmails ?? 0)}</div><div className="kpi-n">segnate con la stella</div>
            </Link>
          </div>

          <section className="sec">
            <div className="sec-h">
              <h2>Da fare</h2>
              <div className="chips">{chip('all', 'Tutti')}{chip('urg', 'Urgenti')}{chip('star', 'Importanti')}{chip('done', 'Fatti')}</div>
            </div>
            {list.length > 0 ? (
              <div className="list">
                {list.slice(0, 30).map((t: any) => <TaskRow key={t.id} t={toView(t)} />)}
                {list.length > 30 && <Link href="/kanban" className="lnk" style={{ alignSelf: 'center' }}>Vedi tutti i {list.length} →</Link>}
              </div>
            ) : (
              <div className="empty">{f === 'done' ? 'Nessuna attività completata di recente.' : f === 'star' ? 'Nessuna attività segnata con la stella.' : 'Niente qui. Ottimo lavoro.'}</div>
            )}
          </section>

          <section className="sec">
            <div className="sec-h"><h2>Prossimi giorni</h2><Link href="/calendario" className="lnk">Apri agenda →</Link></div>
            <CalendarStrip events={events} todayIso={todayIso} />
          </section>

        </main>
      </div>
    </div>
  );
}
