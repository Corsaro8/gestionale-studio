'use client';

import { useState, useTransition } from 'react';

interface Bozza {
  id: string;
  testo: string;
  modello: string;
  style_chips: string[];
  fonti_usate: string[];
  stato: string;
}

export function BozzaBlock({ emailId, bozzaIniziale }: { emailId: string; bozzaIniziale: Bozza | null }) {
  const [bozza, setBozza] = useState<Bozza | null>(bozzaIniziale);
  const [testo, setTesto] = useState(bozzaIniziale?.testo ?? '');
  const [loading, setLoading] = useState(false);
  const [sending, startSending] = useTransition();
  const [sent, setSent] = useState(false);

  async function generate() {
    setLoading(true);
    const res = await fetch('/api/bozza/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email_id: emailId }),
    });
    const { bozza } = await res.json();
    setBozza(bozza);
    setTesto(bozza.testo);
    setLoading(false);
  }

  function send() {
    if (!bozza) return;
    startSending(async () => {
      await fetch(`/api/bozza/${bozza.id}/send`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ testo }),
      });
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div style={{ padding: 16, background: 'var(--gbg)', border: '1px solid var(--grn)', borderRadius: 10, fontSize: 13, color: 'var(--grn)' }}>
        ✓ Risposta inviata
      </div>
    );
  }

  if (!bozza) {
    return (
      <div style={{ padding: 16, background: 'var(--sub)', border: '1px dashed var(--bd)', borderRadius: 10, textAlign: 'center' }}>
        <button onClick={generate} disabled={loading} style={{ padding: '10px 18px', background: 'var(--ac)', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 500, cursor: loading ? 'wait' : 'pointer' }}>
          {loading ? 'Genero bozza…' : 'Genera bozza di risposta'}
        </button>
        <div style={{ marginTop: 8, fontSize: 11, color: 'var(--t3)' }}>Claude scriverà una bozza nel tuo stile</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div className="label">Bozza di risposta</div>
        <div style={{ fontSize: 10, color: 'var(--t3)', display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ width: 5, height: 5, background: '#86efac', borderRadius: 999 }} />
          nel tuo stile
        </div>
      </div>

      <div style={{ border: '1px solid var(--ac)', borderRadius: 8, overflow: 'hidden', background: 'var(--card)' }}>
        <textarea
          value={testo}
          onChange={(e) => setTesto(e.target.value)}
          rows={10}
          style={{ width: '100%', border: 'none', outline: 'none', padding: 14, fontSize: 13, lineHeight: 1.6, color: 'var(--text)', background: 'transparent', resize: 'vertical', fontFamily: 'inherit' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--sub)', borderTop: '1px solid var(--bd)', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, fontSize: 11, color: 'var(--t2)', flexWrap: 'wrap' }}>
            {bozza.style_chips.map((c) => (
              <span key={c} style={{ background: 'var(--card)', border: '1px solid var(--bd)', padding: '2px 8px', borderRadius: 4 }}>{c}</span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={generate} disabled={loading} style={{ padding: '5px 10px', background: 'var(--card)', color: 'var(--t2)', border: '1px solid var(--bd)', borderRadius: 4, fontSize: 11 }}>Rigenera</button>
          </div>
        </div>
      </div>

      {bozza.fonti_usate.length > 0 && (
        <div style={{ marginTop: 10, background: 'var(--sub)', border: '1px solid var(--bd)', borderRadius: 8, padding: '10px 14px', fontSize: 11, color: 'var(--t2)' }}>
          <b style={{ color: 'var(--text)' }}>Fonti stile:</b> {bozza.fonti_usate.join(' · ')}
        </div>
      )}

      <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
        <button onClick={send} disabled={sending} style={{ padding: '10px 20px', background: 'var(--ac)', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600 }}>
          {sending ? 'Invio…' : 'Invia risposta →'}
        </button>
      </div>
    </div>
  );
}
