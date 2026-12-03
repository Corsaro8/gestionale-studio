'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Star, Flame } from 'lucide-react';
import { moveTask, setTaskStar } from '@/app/actions/flags';

const COLS = [
  { k: 'da_fare', label: 'Da fare', color: 'var(--red)' },
  { k: 'in_lavorazione', label: 'In lavorazione', color: 'var(--yl)' },
  { k: 'in_attesa', label: 'In attesa del cliente', color: 'var(--ac)' },
  { k: 'chiuso', label: 'Fatto', color: 'var(--grn)' },
];

export type KTask = { id: string; titolo: string; stato: string; urgenza?: string; scadenza?: string | null; cliente?: string; categoria?: string; email_id?: string | null; importante?: boolean };

export function KanbanBoard({ initial }: { initial: KTask[] }) {
  const [tasks, setTasks] = useState(initial.map((t) => (t.stato === 'pronto' ? { ...t, stato: 'in_lavorazione' } : t)));
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [, start] = useTransition();

  const move = (id: string, stato: string) => {
    setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, stato } : t)));
    start(() => moveTask(id, stato));
  };
  const star = (id: string) => {
    const t = tasks.find((x) => x.id === id); if (!t) return;
    setTasks((ts) => ts.map((x) => (x.id === id ? { ...x, importante: !x.importante } : x)));
    start(() => setTaskStar(id, !t.importante));
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(250px, 1fr))', gap: 14, overflowX: 'auto', alignItems: 'start' }}>
      {COLS.map((c) => {
        const items = tasks.filter((t) => t.stato === c.k).slice(0, c.k === 'chiuso' ? 30 : 200);
        const total = tasks.filter((t) => t.stato === c.k).length;
        return (
          <div key={c.k}
            onDragOver={(e) => { e.preventDefault(); setOver(c.k); }}
            onDragLeave={() => setOver(null)}
            onDrop={() => { if (drag) move(drag, c.k); setDrag(null); setOver(null); }}
            style={{ background: over === c.k ? 'var(--ac-weak)' : 'var(--sub)', border: `1px ${over === c.k ? 'dashed var(--ac)' : 'solid var(--bd)'}`, borderRadius: 14, padding: 12, minHeight: 300, transition: '.12s' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 6px 12px' }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: c.color }} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{c.label}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 600, color: 'var(--t3)', background: 'var(--card)', padding: '2px 8px', borderRadius: 99 }}>{total}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {items.map((t) => {
                const d = t.scadenza ? Math.round((new Date(t.scadenza).getTime() - Date.now()) / 86400000) : null;
                return (
                  <div key={t.id} draggable onDragStart={() => setDrag(t.id)} onDragEnd={() => setDrag(null)}
                    style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderLeft: `3px solid ${t.urgenza === 'alta' ? 'var(--red)' : t.urgenza === 'media' ? 'var(--yl)' : 'var(--bd)'}`, borderRadius: 10, padding: '10px 10px 10px 12px', cursor: 'grab', opacity: drag === t.id ? 0.4 : c.k === 'chiuso' ? 0.65 : 1, boxShadow: 'var(--shadow-sm)' }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                      <Link href={t.email_id ? `/email/${t.email_id}` : '#'} style={{ flex: 1, fontSize: 13, fontWeight: 600, lineHeight: 1.35, color: 'inherit', textDecoration: c.k === 'chiuso' ? 'line-through' : 'none' }}>{t.titolo}</Link>
                      <button onClick={() => star(t.id)} aria-label="Importante" style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', color: t.importante ? '#f59e0b' : 'var(--t3)' }}>
                        <Star size={15} fill={t.importante ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, fontSize: 11, color: 'var(--t3)', alignItems: 'center' }}>
                      {t.cliente && <span>{t.cliente}</span>}
                      {d !== null && <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 3, alignItems: 'center', fontWeight: 600, color: d <= 2 ? 'var(--red)' : d <= 7 ? 'var(--yl)' : 'var(--t3)' }}>{d <= 2 && <Flame size={11} />}{d < 0 ? `scaduta ${-d}gg fa` : d === 0 ? 'oggi' : `fra ${d}gg`}</span>}
                    </div>
                    <select value={t.stato} onChange={(e) => move(t.id, e.target.value)} aria-label="Sposta"
                      style={{ marginTop: 8, width: '100%', fontSize: 11, padding: '4px 6px', border: '1px solid var(--bd)', borderRadius: 6, background: 'var(--sub)', color: 'var(--t2)' }}>
                      {COLS.map((o) => <option key={o.k} value={o.k}>→ {o.label}</option>)}
                    </select>
                  </div>
                );
              })}
              {items.length === 0 && <div style={{ fontSize: 12, color: 'var(--t3)', textAlign: 'center', padding: 20 }}>Trascina qui</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
