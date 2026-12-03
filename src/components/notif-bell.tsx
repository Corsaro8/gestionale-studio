'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, Flame, Clock } from 'lucide-react';

export type Notif = { id: string; kind: 'scadenza' | 'risposta'; title: string; sub: string; href: string };

export function NotifBell({ items }: { items: Notif[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className="ib" onClick={() => setOpen(!open)} aria-label="Notifiche">
        <Bell size={17} strokeWidth={1.8} />
        {items.length > 0 && <span className="ib-dot">{items.length}</span>}
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 44, width: 360, background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 12, boxShadow: 'var(--shadow-hover)', zIndex: 50, overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', fontSize: 13, fontWeight: 600, borderBottom: '1px solid var(--bd)' }}>Da non dimenticare</div>
          {items.length === 0 && <div style={{ padding: 20, fontSize: 13, color: 'var(--t3)', textAlign: 'center' }}>Nessun promemoria. Tutto sotto controllo.</div>}
          {items.map((n) => (
            <Link key={n.id} href={n.href} onClick={() => setOpen(false)} style={{ display: 'flex', gap: 12, padding: '12px 16px', borderBottom: '1px solid var(--bd)', textDecoration: 'none', color: 'inherit' }}>
              <span style={{ color: n.kind === 'scadenza' ? 'var(--red)' : 'var(--yl)', marginTop: 2 }}>
                {n.kind === 'scadenza' ? <Flame size={16} /> : <Clock size={16} />}
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 600 }}>{n.title}</span>
                <span style={{ display: 'block', fontSize: 12, color: 'var(--t3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.sub}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
