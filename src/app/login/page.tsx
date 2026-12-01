'use client';

import { useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400, background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 12, padding: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ width: 36, height: 36, background: 'var(--ac)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>S</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Studio</h1>
            <div style={{ fontSize: 12, color: 'var(--t3)' }}>Accedi al gestionale</div>
          </div>
        </div>

        {sent ? (
          <div style={{ padding: 16, background: 'var(--sub)', border: '1px solid var(--bd)', borderRadius: 8, fontSize: 14 }}>
            Ti abbiamo mandato un link di accesso a <b>{email}</b>. Aprilo per entrare.
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <label style={{ display: 'block', fontSize: 12, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="tu@rmnet.it"
              style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--bd)', borderRadius: 7, background: 'var(--sub)', color: 'var(--text)', fontSize: 14, fontFamily: 'inherit', marginBottom: 16 }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '11px', background: 'var(--ac)', color: '#fff', border: 'none', borderRadius: 7, fontSize: 14, fontWeight: 500, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.6 : 1 }}
            >
              {loading ? 'Invio...' : 'Ricevi link di accesso'}
            </button>
            {error && <div style={{ marginTop: 12, color: 'var(--red)', fontSize: 13 }}>{error}</div>}
            <div style={{ marginTop: 16, fontSize: 11, color: 'var(--t3)', lineHeight: 1.5 }}>
              Riceverai un'email con un link cliccabile. Niente password da ricordare.
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
