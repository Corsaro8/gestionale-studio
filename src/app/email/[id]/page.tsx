import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { BozzaBlock } from './bozza-block';

export const dynamic = 'force-dynamic';

export default async function EmailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await supabaseServer();

  const { data: email } = await sb
    .from('emails')
    .select('*, clienti(nome, piva)')
    .eq('id', id)
    .single();

  const { data: bozze } = await sb
    .from('bozze')
    .select('*')
    .eq('email_id', id)
    .order('generated_at', { ascending: false })
    .limit(1);
  const bozza = bozze?.[0];

  if (!email) return <div style={{ padding: 40 }}>Email non trovata</div>;
  if (!email.letta) await sb.from('emails').update({ letta: true }).eq('id', id);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Email" subtitle={`da ${email.from_email}`} />
      <div style={{ display: 'flex', flex: 1 }}>
        <NavSidebar active="email" />
        <main style={{ flex: 1, padding: 28, overflowY: 'auto' }}>
          <div style={{ maxWidth: 820, margin: '0 auto' }}>

            <div style={{ marginBottom: 20 }}>
              <h1 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 700 }}>{email.subject}</h1>
              <div style={{ fontSize: 13, color: 'var(--t2)' }}>
                da <b style={{ color: 'var(--text)' }}>{email.from_name || email.from_email}</b> &lt;{email.from_email}&gt; · {new Date(email.sent_at).toLocaleString('it-IT')}
              </div>
            </div>

            {/* Classificazione */}
            <div style={{ background: 'var(--sub)', border: '1px solid var(--bd)', borderRadius: 10, padding: '14px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 14, marginBottom: 20 }}>
              <Field label="Categoria" value={email.categoria ?? '—'} />
              <Field label="Cliente" value={email.clienti?.nome ?? '—'} />
              <Field label="Urgenza" value={email.urgenza ?? '—'} color={email.urgenza === 'alta' ? 'var(--red)' : undefined} />
              <Field label="Stato" value={email.stato} />
            </div>

            {/* Sintesi AI */}
            {email.sintesi && (
              <div style={{ marginBottom: 20 }}>
                <div className="label">Sintesi automatica</div>
                <div style={{ background: 'var(--bbg)', border: '1px solid var(--bd)', borderRadius: 8, padding: '12px 14px', fontSize: 13, lineHeight: 1.5 }}>
                  {email.sintesi}
                </div>
                {email.azione_suggerita && (
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--t2)' }}>
                    <b>Azione:</b> {email.azione_suggerita}
                  </div>
                )}
              </div>
            )}

            {/* Bozza */}
            <BozzaBlock emailId={id} bozzaIniziale={bozza ?? null} />

            {/* Corpo */}
            <div style={{ marginTop: 28 }}>
              <div className="label">Corpo email</div>
              <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 8, padding: 16, fontSize: 13, color: 'var(--t2)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {email.body_plain}
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}

function Field({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div style={{ fontSize: 10, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 500, color: color ?? 'var(--text)' }}>{value}</div>
    </div>
  );
}
