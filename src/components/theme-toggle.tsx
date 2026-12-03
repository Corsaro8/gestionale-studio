'use client';

import { useEffect, useState } from 'react';

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const saved = (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
    setTheme(saved);
    document.documentElement.dataset.theme = saved;
  }, []);

  function toggle() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
  }

  return (
    <button
      onClick={toggle}
      aria-label={`Passa a tema ${theme === 'light' ? 'scuro' : 'chiaro'}`}
      style={{
        width: 36, height: 36, background: 'var(--sub)', border: '1px solid var(--bd)', borderRadius: 8,
        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
        color: 'var(--t2)', fontSize: 15, padding: 0,
      }}
    >
      {theme === 'light' ? '☾' : '☀'}
    </button>
  );
}
