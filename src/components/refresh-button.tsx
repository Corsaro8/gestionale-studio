'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

export function RefreshButton() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function run() {
    setLoading(true);
    try { await fetch('/api/sync', { method: 'POST' }); } catch {}
    router.refresh();
    setLoading(false);
  }
  return (
    <button className="ib" onClick={run} disabled={loading} aria-label="Aggiorna email" title="Aggiorna email">
      <RefreshCw size={17} strokeWidth={1.8} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
      <style>{'@keyframes spin{to{transform:rotate(360deg)}}'}</style>
    </button>
  );
}
