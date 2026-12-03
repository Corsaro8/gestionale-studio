'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Check, Star, ArrowRight, Flame, Clock } from 'lucide-react';
import { setTaskDone, setTaskStar } from '@/app/actions/flags';

export type TaskView = {
  id: string; titolo: string; meta: string; href: string;
  badges: { tone: 'red' | 'yel' | 'blu' | 'grn' | 'gray'; icon?: 'flame' | 'clock'; text: string }[];
  done: boolean; star: boolean; cta?: string;
};

export function TaskRow({ t }: { t: TaskView }) {
  const [done, setDone] = useState(t.done);
  const [star, setStar] = useState(t.star);
  const [, start] = useTransition();

  return (
    <div className={`row ${done ? 'done' : ''}`}>
      <button className={`ck ${done ? 'on' : ''}`} aria-label={done ? 'Riapri' : 'Segna come fatto'}
        onClick={() => { const v = !done; setDone(v); start(() => setTaskDone(t.id, v)); }}>
        {done && <Check size={14} strokeWidth={3} />}
      </button>
      <Link href={t.href} className="row-b" style={{ textDecoration: 'none', color: 'inherit' }}>
        {t.badges.length > 0 && (
          <div className="badges">
            {t.badges.map((b, i) => (
              <span key={i} className={`badge t-${b.tone}`}>
                {b.icon === 'flame' && <Flame size={11} strokeWidth={2.4} />}
                {b.icon === 'clock' && <Clock size={11} strokeWidth={2.4} />}
                {b.text}
              </span>
            ))}
          </div>
        )}
        <div className="row-t">{t.titolo}</div>
        {t.meta && <div className="row-m">{t.meta}</div>}
      </Link>
      <button className={`star ${star ? 'on' : ''}`} aria-label="Importante"
        onClick={() => { const v = !star; setStar(v); start(() => setTaskStar(t.id, v)); }}>
        <Star size={18} strokeWidth={1.8} fill={star ? 'currentColor' : 'none'} />
      </button>
      {t.cta && !done && <Link href={t.href} className="cta">{t.cta}<ArrowRight size={14} /></Link>}
    </div>
  );
}
