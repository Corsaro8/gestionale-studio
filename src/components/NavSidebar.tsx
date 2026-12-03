import Link from 'next/link';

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

export function TopBar({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 28px', background: 'var(--card)', borderBottom: '1px solid var(--bd)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 30, height: 30, background: 'var(--ac)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14 }}>S</div>
        <div style={{ lineHeight: 1.2 }}>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{title}</div>
          {subtitle && <div style={{ fontSize: 11, color: 'var(--t3)' }}>{subtitle}</div>}
        </div>
      </div>
    </header>
  );
}
