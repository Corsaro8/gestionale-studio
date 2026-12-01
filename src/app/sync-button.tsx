'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SyncButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ fetched: number; classified: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function onSync() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await fetch('/api/sync', { method: 'POST' });
      const data = await r.json();
      if (!r.ok) {
        setError(data.error || 'Errore durante la sincronizzazione');
      } else {
        setResult({ fetched: data.fetched ?? 0, classified: data.classified ?? 0 });
        // Ricarica la dashboard per aggiornare KPI, task, scadenze
        router.refresh();
        // Nasconde il messaggio dopo 5s
        setTimeout(() => setResult(null), 5000);
      }
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <button
        onClick={onSync}
        disabled={loading}
        style={{
          padding: '9px 16px',
          background: loading ? 'var(--sub2)' : 'var(--ac)',
          color: '#fff',
          border: 'none',
          borderRadius: 7,
          fontSize: 13,
          fontWeight: 500,
          cursor: loading ? 'wait' : 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span style={{ display: 'inline-block', animation: loading ? 'spin 1s linear infinite' : 'none', fontSize: 14 }}>
          {loading ? '⟳' : '↻'}
        </span>
        {loading ? 'Sincronizzo...' : 'Sincronizza ora'}
      </button>

      {result && (
        <span style={{ fontSize: 12, color: 'var(--grn)', background: 'var(--gbg, rgba(0,200,100,0.1))', padding: '4px 10px', borderRadius: 5 }}>
          {result.fetched} email scaricate, {result.classified} classificate
        </span>
      )}
      {error && (
        <span style={{ fontSize: 12, color: 'var(--red)', background: 'var(--rbg)', padding: '4px 10px', borderRadius: 5 }}>
          {error}
        </span>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
