'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export function SyncButton({ ultimaSync, inCorso }: { ultimaSync?: string | null; inCorso?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ fetched: number; classified: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cronRunning, setCronRunning] = useState(inCorso ?? false);
  const router = useRouter();

  // Polling leggero: ogni 10s ricarica la pagina per vedere nuovi dati del cron automatico
  useEffect(() => {
    const t = setInterval(() => {
      if (!loading) router.refresh();
    }, 15000);
    return () => clearInterval(t);
  }, [loading, router]);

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
        router.refresh();
        setTimeout(() => setResult(null), 8000);
      }
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  const showSpinner = loading || cronRunning;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <button
        onClick={onSync}
        disabled={loading}
        style={{
          padding: '9px 16px',
          background: loading ? 'var(--sub2)' : 'var(--ac)',
          color: loading ? 'var(--t2)' : '#fff',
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
        <span style={{ display: 'inline-block', animation: showSpinner ? 'spin 1s linear infinite' : 'none', fontSize: 15, lineHeight: 1 }}>
          ⟳
        </span>
        {loading ? 'Scarico email...' : 'Aggiorna ora'}
      </button>

      <span style={{ fontSize: 12, color: 'var(--t3)' }}>
        {ultimaSync ? `Ultima sincronizzazione: ${formatRel(ultimaSync)}` : 'Mai sincronizzato'}
      </span>

      {result && (
        <span style={{ fontSize: 12, color: 'var(--grn, #16a34a)', background: 'rgba(22,163,74,0.1)', padding: '4px 10px', borderRadius: 5, fontWeight: 500 }}>
          ✓ {result.fetched} email scaricate · {result.classified} classificate
        </span>
      )}
      {error && (
        <span style={{ fontSize: 12, color: 'var(--red)', background: 'var(--rbg)', padding: '4px 10px', borderRadius: 5 }}>
          ✗ {error}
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

function formatRel(iso: string): string {
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const diffSec = Math.round(diffMs / 1000);
  if (diffSec < 60) return `${diffSec}s fa`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min fa`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `${diffH} ore fa`;
  return d.toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
