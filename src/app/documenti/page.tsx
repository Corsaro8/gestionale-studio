import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';

export const dynamic = 'force-dynamic';

export default async function DocumentiPage() {
  const sb = await supabaseServer();
  const { data: allegati } = await sb
    .from('allegati')
    .select('id, filename, content_type, size_bytes, email_id, created_at, emails(subject, from_name, from_email, clienti(nome))')
    .order('created_at', { ascending: false })
    .limit(100);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Documenti" subtitle={`${allegati?.length ?? 0} allegati scaricati dalle email`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="documenti" />
        <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>
          {allegati && allegati.length > 0 ? (
            <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10 }}>
              {allegati.map((a: any, i: number) => (
                <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 18px', borderBottom: i < allegati.length - 1 ? '1px solid var(--bd)' : 'none' }}>
                  <div style={{ width: 36, height: 36, background: 'var(--sub2)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: 'var(--t2)' }}>
                    {ext(a.filename)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.filename}</div>
                    <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 2 }}>
                      {a.emails?.clienti?.nome || a.emails?.from_name || a.emails?.from_email || '—'} · {formatSize(a.size_bytes)}
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--t3)' }}>
                    {new Date(a.created_at).toLocaleDateString('it-IT')}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: 40, background: 'var(--card)', border: '1px dashed var(--bd)', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Nessun documento ancora</div>
              <div style={{ fontSize: 13, color: 'var(--t2)', lineHeight: 1.5 }}>
                Qui compaiono gli allegati scaricati dalle email in arrivo:<br />
                fatture, ricevute, F24, contratti, ecc.
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function ext(filename: string) {
  const parts = filename?.split('.');
  return (parts?.[parts.length - 1] || '?').slice(0, 4).toUpperCase();
}
function formatSize(bytes: number) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
