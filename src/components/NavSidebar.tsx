import Link from 'next/link';
import { Sun, ListTodo, CalendarDays, Mail, FileText, Users, ArrowLeftRight, Settings, Search } from 'lucide-react';
import { supabaseServer } from '@/lib/supabase/server';
import { ThemeToggle } from './theme-toggle';
import { NotifBell, type Notif } from './notif-bell';
import { RefreshButton } from './refresh-button';

type Active = 'oggi' | 'clienti' | 'kanban' | 'calendario' | 'email' | 'documenti' | 'impostazioni' | 'convertitore';

export async function NavSidebar({ active }: { active: Active }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const [{ count: openTasks }, { count: unread }, { data: profilo }] = await Promise.all([
    sb.from('tasks').select('id', { count: 'exact', head: true }).in('stato', ['da_fare', 'in_lavorazione', 'in_attesa']),
    sb.from('emails').select('id', { count: 'exact', head: true }).eq('letta', false).eq('direction', 'in').or('categoria.is.null,categoria.not.in.(spam,ricevute)'),
    user ? sb.from('profili_utente').select('nome, initials, email').eq('id', user.id).maybeSingle() : Promise.resolve({ data: null } as any),
  ]);

  const nome = profilo?.nome || (user?.email ?? '').split('@')[0];
  const initials = profilo?.initials || nome.slice(0, 2).toUpperCase();

  const lavoro = [
    { k: 'oggi', label: 'Oggi', Icon: Sun, href: '/' },
    { k: 'kanban', label: 'Tasks', Icon: ListTodo, href: '/kanban', count: openTasks },
    { k: 'calendario', label: 'Agenda', Icon: CalendarDays, href: '/calendario' },
    { k: 'email', label: 'Email', Icon: Mail, href: '/email', count: unread },
    { k: 'documenti', label: 'Documenti', Icon: FileText, href: '/documenti' },
    { k: 'clienti', label: 'Clienti', Icon: Users, href: '/clienti' },
  ];
  const strumenti = [
    { k: 'convertitore', label: 'Convertitore', Icon: ArrowLeftRight, href: '/convertitore' },
    { k: 'impostazioni', label: 'Impostazioni', Icon: Settings, href: '/impostazioni' },
  ];

  const Item = ({ it }: { it: any }) => (
    <Link href={it.href} className={`sb-item ${active === it.k ? 'on' : ''}`} title={it.label}>
      <it.Icon size={17} strokeWidth={1.8} />
      <span className="sb-hide">{it.label}</span>
      {!!it.count && <span className="cnt">{it.count}</span>}
    </Link>
  );

  return (
    <>
      <div className="sb-spacer" />
      <aside className="sb">
        <div className="sb-brand">
          <div className="sb-mark">S</div>
          <div className="sb-hide">
            <div style={{ fontSize: 15, fontWeight: 600 }}>Studio</div>
            <div style={{ fontSize: 11, color: 'var(--t3)' }}>Gestionale email</div>
          </div>
        </div>
        <div className="sb-label">Lavoro</div>
        {lavoro.map((it) => <Item key={it.k} it={it} />)}
        <div className="sb-label">Strumenti</div>
        {strumenti.map((it) => <Item key={it.k} it={it} />)}
        <div className="sb-foot">
          <div className="sb-av">{initials}</div>
          <div className="sb-hide" style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nome}</div>
            <div style={{ fontSize: 11, color: 'var(--t3)' }}>{user?.email}</div>
          </div>
          <span className="sb-hide"><ThemeToggle /></span>
        </div>
      </aside>
    </>
  );
}

export async function TopBar({ title, subtitle }: { title: string; subtitle?: string }) {
  const sb = await supabaseServer();
  const today = new Date();
  const in5 = new Date(today); in5.setDate(today.getDate() + 5);
  const twoDaysAgo = new Date(today); twoDaysAgo.setDate(today.getDate() - 2);

  const [{ data: scad }, { data: senzaRisposta }] = await Promise.all([
    sb.from('scadenze').select('id, titolo, data_scadenza, email_id').eq('completata', false)
      .lte('data_scadenza', in5.toISOString().slice(0, 10)).order('data_scadenza').limit(5),
    sb.from('emails').select('id, subject, from_name, from_email, received_at')
      .eq('direction', 'in').eq('stato', 'nuovo').in('categoria', ['consulenza', 'nuovo_cliente', 'documenti'])
      .lte('received_at', twoDaysAgo.toISOString()).order('received_at').limit(5),
  ]);

  const notifs: Notif[] = [
    ...(scad ?? []).map((s: any) => {
      const diff = Math.round((new Date(s.data_scadenza).getTime() - today.getTime()) / 86400000);
      return { id: 's' + s.id, kind: 'scadenza' as const, title: s.titolo,
        sub: diff < 0 ? `Scaduta da ${-diff} giorni` : diff === 0 ? 'Scade oggi' : `Scade fra ${diff} giorni`,
        href: s.email_id ? `/email/${s.email_id}` : '/calendario' };
    }),
    ...(senzaRisposta ?? []).map((e: any) => {
      const days = Math.round((today.getTime() - new Date(e.received_at).getTime()) / 86400000);
      return { id: 'e' + e.id, kind: 'risposta' as const, title: `${e.from_name || e.from_email} aspetta risposta`,
        sub: `${e.subject} · da ${days} giorni`, href: `/email/${e.id}` };
    }),
  ];

  return (
    <header className="tb">
      <div style={{ minWidth: 0, marginRight: 8 }}>
        <div style={{ fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap' }}>{title}</div>
        {subtitle && <div style={{ fontSize: 11.5, color: 'var(--t3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{subtitle}</div>}
      </div>
      <form action="/email" className="tb-search" style={{ marginLeft: 'auto' }}>
        <Search size={16} />
        <input name="q" placeholder="Cerca email, cliente, oggetto…" />
      </form>
      <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
        <NotifBell items={notifs} />
        <RefreshButton />
      </div>
    </header>
  );
}
