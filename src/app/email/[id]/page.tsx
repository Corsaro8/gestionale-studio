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

  const { data: allegati } = await sb.from('allegati').select('id, filename, size_bytes, storage_path').eq('email_id', id).not('content_type', 'ilike', 'message/%').not('content_type', 'ilike', 'text/rfc822%').order('filename');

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

            {/* Allegati */}
            {allegati && allegati.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div className="label">Allegati ({allegati.length})</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {allegati.map((a: any) => {
                    const ext = (a.filename.split('.').pop() || '').slice(0, 4).toUpperCase();
                    const kb = a.size_bytes ? (a.size_bytes > 1048576 ? `${(a.size_bytes / 1048576).toFixed(1)} MB` : `${Math.round(a.size_bytes / 1024)} KB`) : '';
                    const inner = (
                      <>
                        <span style={{ fontSize: 10, fontWeight: 700, color: '#fff', background: ext === 'PDF' ? '#d13c3c' : /XLS|CSV/.test(ext) ? '#217346' : /DOC/.test(ext) ? '#2b579a' : '#5a6378', borderRadius: 5, padding: '4px 6px' }}>{ext || 'FILE'}</span>
                        <span style={{ minWidth: 0 }}>
                          <span style={{ display: 'block', fontSize: 13, fontWeight: 500, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.filename}</span>
                          <span style={{ display: 'block', fontSize: 11, color: 'var(--t3)' }}>{a.storage_path ? `${kb} · tocca per aprire` : 'non salvato'}</span>
                        </span>
                      </>
                    );
                    const st = { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', border: '1px solid var(--bd)', borderRadius: 10, background: 'var(--card)', textDecoration: 'none', color: 'inherit' } as const;
                    return a.storage_path
                      ? <a key={a.id} href={`/api/allegati/${a.id}/download`} target="_blank" rel="noopener" style={st}>{inner}</a>
                      : <div key={a.id} style={st}>{inner}</div>;
                  })}
                </div>
              </div>
            )}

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
