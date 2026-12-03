import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { ThemeToggle } from './theme-toggle';

export function NavSidebar({ active }: { active: 'oggi' | 'clienti' | 'kanban' | 'calendario' | 'email' | 'documenti' | 'impostazioni' }) {
  const items = [
    { k: 'oggi', label: 'Oggi', icon: '●', href: '/' },
    { k: 'clienti', label: 'Clienti', icon: '◉', href: '/clienti' },
    { k: 'kanban', label: 'Tasks', icon: '◆', href: '/kanban' },
    { k: 'calendario', label: 'Agenda', icon: '▦', href: '/calendario' },
    { k: 'email', label: 'Email', icon: '✉', href: '/email' },
    { k: 'documenti', label: 'Doc', icon: '▤', href: '/documenti' },
  ] as const;

  return (
    <aside style={{ width: 72, flexShrink: 0, background: 'var(--card)', borderRight: '1px solid var(--bd)', padding: '16px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'sticky', top: 0, height: '100vh', alignSelf: 'flex-start' }}>
      {items.map((it) => {
        const isActive = active === it.k;
        return (
          <Link key={it.k} href={it.href} style={{
            width: 44, height: 44,
            background: isActive ? 'var(--ac)' : 'transparent',
            color: isActive ? '#fff' : 'var(--t3)',
            borderRadius: 10, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            fontSize: 9, fontWeight: 600, gap: 2, textDecoration: 'none',
          }}>
            <span style={{ fontSize: 14 }}>{it.icon}</span>
            {it.label}
          </Link>
        );
      })}
      <div style={{ flex: 1 }} />
      <Link href="/impostazioni" style={{
        width: 44, height: 44,
        background: active === 'impostazioni' ? 'var(--ac)' : 'transparent',
        color: active === 'impostazioni' ? '#fff' : 'var(--t3)',
        borderRadius: 10, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        fontSize: 9, fontWeight: 600, gap: 2, textDecoration: 'none',
      }}>
        <span style={{ fontSize: 14 }}>⚙</span>Impost.
      </Link>
    </aside>
  );
}

export async function TopBar({ title, subtitle, cta }: { title: string; subtitle?: string; cta?: React.ReactNode }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: profilo } = user
    ? await sb.from('profili_utente').select('nome, initials, avatar_color, ruolo, email').eq('id', user.id).maybeSingle()
    : { data: null };
  const { data: utenti } = await sb.from('profili_utente').select('initials, avatar_color, nome');

  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 28px', background: 'var(--card)', borderBottom: '1px solid var(--bd)', position: 'sticky', top: 0, zIndex: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 36, height: 36, background: 'var(--ac)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 15 }}>S</div>
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 11, color: 'var(--t3)' }}>{subtitle}</div>}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <ThemeToggle />
        {cta}
        <div style={{ display: 'flex', gap: -4 }}>
          {(utenti ?? []).slice(0, 4).map((u: any, i: number) => (
            <div key={i} title={u.nome} style={{
              width: 32, height: 32, borderRadius: 999,
              background: u.avatar_color || '#1e3a5f', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 600,
              marginLeft: i > 0 ? -8 : 0, border: '2px solid var(--card)',
            }}>{u.initials || '?'}</div>
          ))}
        </div>
      </div>
    </header>
  );
}
