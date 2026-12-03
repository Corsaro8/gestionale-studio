'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ChevronRight as Go } from 'lucide-react';

export type CalEvent = { date: string; ora?: string; titolo: string; sub?: string; color: string; href: string };

const GG = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const MM = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function CalendarStrip({ events, todayIso }: { events: CalEvent[]; todayIso: string }) {
  const today = new Date(todayIso + 'T12:00:00');
  const [off, setOff] = useState(0);
  const [sel, setSel] = useState(todayIso);

  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(today); d.setDate(today.getDate() + off + i); return d; });
  const byDay = (k: string) => events.filter((e) => e.date === k);
  const selDate = new Date(sel + 'T12:00:00');
  const selEvents = byDay(sel);

  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 16, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <span style={{ fontSize: 14, fontWeight: 600, marginRight: 'auto' }}>{MM[days[0].getMonth()]} {days[0].getFullYear()}</span>
        <button className="ib" onClick={() => setOff(off - 7)} aria-label="Settimana precedente"><ChevronLeft size={17} /></button>
        <button className="btn" style={{ padding: '7px 12px' }} onClick={() => { setOff(0); setSel(todayIso); }}>Oggi</button>
        <button className="ib" onClick={() => setOff(off + 7)} aria-label="Settimana successiva"><ChevronRight size={17} /></button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(64px, 1fr))', gap: 8, overflowX: 'auto' }}>
        {days.map((d) => {
          const k = iso(d); const ev = byDay(k); const isToday = k === todayIso; const isSel = k === sel;
          return (
            <button key={k} onClick={() => setSel(k)} style={{
              border: `1px solid ${isSel ? 'var(--ac)' : 'var(--bd)'}`, background: isSel ? 'var(--ac-weak)' : 'var(--card)',
              borderRadius: 12, padding: '10px 6px 12px', minHeight: 96, display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', color: 'inherit', font: 'inherit',
            }}>
              <span style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--t3)', fontWeight: 600 }}>{GG[d.getDay()]}</span>
              <span style={{ fontSize: 18, fontWeight: 600, margin: '6px 0 8px', width: 34, height: 34, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', background: isToday ? 'var(--ac)' : 'transparent', color: isToday ? '#fff' : 'inherit' }}>{d.getDate()}</span>
              <span style={{ display: 'flex', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
                {ev.slice(0, 6).map((e, i) => <span key={i} style={{ width: 6, height: 6, borderRadius: 99, background: e.color }} />)}
              </span>
              {ev.length > 0 && <span style={{ fontSize: 10.5, color: 'var(--t3)', marginTop: 6 }}>{ev.length} {ev.length === 1 ? 'evento' : 'eventi'}</span>}
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 12, color: 'var(--t3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em', padding: '4px 2px' }}>
          {GG[selDate.getDay()]} {selDate.getDate()} {MM[selDate.getMonth()]}
        </div>
        {selEvents.length === 0 && <div style={{ padding: 14, textAlign: 'center', color: 'var(--t3)', fontSize: 13 }}>Nessun impegno in questo giorno.</div>}
        {selEvents.map((e, i) => (
          <Link key={i} href={e.href} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 10, background: 'var(--sub)', borderLeft: `3px solid ${e.color}`, textDecoration: 'none', color: 'inherit' }}>
            <span className="mono" style={{ fontSize: 11, color: 'var(--t3)', width: 48, fontWeight: 600 }}>{e.ora || '—'}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 13.5, fontWeight: 500 }}>{e.titolo}</span>
              {e.sub && <span style={{ display: 'block', fontSize: 12, color: 'var(--t3)' }}>{e.sub}</span>}
            </span>
            <Go size={16} color="var(--t3)" />
          </Link>
        ))}
      </div>
    </div>
  );
}
