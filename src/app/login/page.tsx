'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const sb = supabaseBrowser();

    // Prova prima login (se già registrato)
    const { error: loginErr } = await sb.auth.signInWithPassword({ email, password });
    if (!loginErr) {
      router.push('/');
      router.refresh();
      return;
    }

    // Se credenziali invalide, prova a registrare (primo accesso)
    const msg = loginErr.message?.toLowerCase() || '';
    if (msg.includes('invalid') || msg.includes('credentials')) {
      const { error: signupErr } = await sb.auth.signUp({ email, password });
      if (signupErr) {
        setLoading(false);
        setError(
          signupErr.message?.includes('not in allowlist') || signupErr.message?.includes('Database error')
            ? 'Email non autorizzata. Contatta Francesco per essere aggiunto.'
            : signupErr.message
        );
        return;
      }
      // Dopo signup fa già sessione (se email confirm è off)
      router.push('/');
      router.refresh();
      return;
    }

    setLoading(false);
    setError(loginErr.message);
  }

  async function onGoogle() {
    setGoogleLoading(true);
    setError(null);
    const sb = supabaseBrowser();
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setGoogleLoading(false);
      setError(error.message);
    }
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

        {/* Google */}
        <button
          type="button"
          onClick={onGoogle}
          disabled={googleLoading || loading}
          style={{
            width: '100%', padding: '11px', background: '#fff', color: '#1f1f1f', border: '1px solid #dadce0', borderRadius: 7,
            fontSize: 14, fontWeight: 500, cursor: googleLoading ? 'wait' : 'pointer', opacity: googleLoading ? 0.7 : 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 16,
          }}
        >
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917"/>
            <path fill="#FF3D00" d="m6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691"/>
            <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.9 11.9 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44"/>
            <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12 12 0 0 1-4.087 5.571l.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917"/>
          </svg>
          {googleLoading ? 'Reindirizzamento...' : 'Accedi con Google'}
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 16px', color: 'var(--t3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          <div style={{ flex: 1, height: 1, background: 'var(--bd)' }} />
          <span>oppure</span>
          <div style={{ flex: 1, height: 1, background: 'var(--bd)' }} />
        </div>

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
            autoComplete="username"
            style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--bd)', borderRadius: 7, background: 'var(--sub)', color: 'var(--text)', fontSize: 14, fontFamily: 'inherit', marginBottom: 12 }}
          />

          <label style={{ display: 'block', fontSize: 12, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            placeholder="min 6 caratteri"
            autoComplete="current-password"
            style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--bd)', borderRadius: 7, background: 'var(--sub)', color: 'var(--text)', fontSize: 14, fontFamily: 'inherit', marginBottom: 16 }}
          />

          <button
            type="submit"
            disabled={loading || googleLoading}
            style={{ width: '100%', padding: '11px', background: 'var(--ac)', color: '#fff', border: 'none', borderRadius: 7, fontSize: 14, fontWeight: 500, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.6 : 1 }}
          >
            {loading ? 'Accesso...' : 'Accedi'}
          </button>

          {error && <div style={{ marginTop: 12, color: 'var(--red)', fontSize: 13 }}>{error}</div>}

          <div style={{ marginTop: 16, fontSize: 11, color: 'var(--t3)', lineHeight: 1.5 }}>
            Primo accesso? Metti l'email e una password a tua scelta (min 6 caratteri): il tuo account viene creato automaticamente.
          </div>
        </form>
      </div>
    </div>
  );
}
