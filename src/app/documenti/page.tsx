import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';

export const dynamic = 'force-dynamic';

export default async function DocumentiPage() {
  const sb = await supabaseServer();
  const { data: allegati } = await sb
    .from('allegati')
    .select('id, filename, content_type, size_bytes, storage_path, email_id, created_at, emails(subject, from_name, from_email, clienti(nome))')
    .order('created_at', { ascending: false })
    .limit(200);

  const totalBytes = (allegati ?? []).reduce((acc, a: any) => acc + (a.size_bytes || 0), 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Documenti" subtitle={`${allegati?.length ?? 0} allegati dalle email · ${formatSize(totalBytes)} totali`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="documenti" />
        <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>

          {allegati && allegati.length > 0 ? (
            <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10 }}>
              {allegati.map((a: any, i: number) => {
                const hasFile = !!a.storage_path;
                return (
                  <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 18px', borderBottom: i < allegati.length - 1 ? '1px solid var(--bd)' : 'none' }}>
                    <div style={{ width: 44, height: 44, background: iconBg(a.filename), borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                      {ext(a.filename)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.filename}</div>
                      <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 2 }}>
                        {a.emails?.clienti?.nome || a.emails?.from_name || a.emails?.from_email || '—'}
                        {a.emails?.subject && ` · ${a.emails.subject.slice(0, 70)}`}
                      </div>
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--t3)', width: 60, textAlign: 'right' }}>
                      {formatSize(a.size_bytes)}
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--t3)', width: 90, textAlign: 'right' }}>
                      {new Date(a.created_at).toLocaleDateString('it-IT')}
                    </div>
                    {hasFile ? (
                      <a href={`/api/allegati/${a.id}/download`} target="_blank" rel="noopener" style={{ padding: '7px 14px', background: 'var(--ac)', color: '#fff', textDecoration: 'none', borderRadius: 6, fontSize: 12, fontWeight: 500 }}>
                        Apri
                      </a>
                    ) : (
                      <span style={{ padding: '7px 14px', color: 'var(--t3)', fontSize: 11, fontStyle: 'italic' }}>
                        non salvato
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: 40, background: 'var(--card)', border: '1px dashed var(--bd)', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Nessun documento ancora</div>
              <div style={{ fontSize: 13, color: 'var(--t2)', lineHeight: 1.5 }}>
                Qui compaiono gli allegati scaricati dalle email in arrivo:<br />
                PDF (fatture, F24, contratti), Word, Excel, immagini.<br />
                Firme digitali PEC vengono saltate automaticamente.
              </div>
              <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 14 }}>
                Serve <Link href="/convertitore">convertire un file</Link>?
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

function ext(filename: string): string {
  const parts = filename?.split('.');
  return (parts?.[parts.length - 1] || '?').slice(0, 4).toUpperCase();
}
function formatSize(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
function iconBg(filename: string): string {
  const e = ext(filename).toLowerCase();
  if (e === 'pdf') return '#d13c3c';
  if (['doc', 'docx'].includes(e)) return '#2b579a';
  if (['xls', 'xlsx', 'csv'].includes(e)) return '#217346';
  if (['ppt', 'pptx'].includes(e)) return '#d24726';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic'].includes(e)) return '#7b61ff';
  if (['zip', 'rar', '7z'].includes(e)) return '#8b7355';
  return '#5a6378';
}
