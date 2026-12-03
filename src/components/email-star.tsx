'use client';
import { useState, useTransition } from 'react';
import { Star } from 'lucide-react';
import { setEmailStar } from '@/app/actions/flags';

export function EmailStar({ id, on }: { id: string; on: boolean }) {
  const [v, setV] = useState(on);
  const [, start] = useTransition();
  return (
    <button className={`star ${v ? 'on' : ''}`} aria-label="Importante"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); const n = !v; setV(n); start(() => setEmailStar(id, n)); }}>
      <Star size={17} strokeWidth={1.8} fill={v ? 'currentColor' : 'none'} />
    </button>
  );
}
