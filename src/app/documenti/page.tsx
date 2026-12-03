import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { Search } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DocumentiPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q: rawQ } = await searchParams;
  const q = (rawQ ?? '').trim().replace(/[%,()]/g, ' ').trim();
  const sb = await supabaseServer();
  let query = sb
    .from('allegati')
    .select('id, filename, content_type, size_bytes, storage_path, email_id, created_at, emails(subject, from_name, from_email, clienti(nome))')
    .not('content_type', 'ilike', 'message/%')
    .not('content_type', 'ilike', 'text/rfc822%')
    .order('created_at', { ascending: false })
    .limit(q ? 500 : 200);
  if (q) {
    // email che corrispondono (mittente, nome, oggetto) → tutti i loro allegati, più quelli col nome file che corrisponde
    const { data: match } = await sb.from('emails').select('id')
      .or(`from_email.ilike.%${q}%,from_name.ilike.%${q}%,subject.ilike.%${q}%`).limit(1000);
    const ids = (match ?? []).map((e: any) => e.id);
    query = ids.length
      ? query.or(`filename.ilike.%${q}%,email_id.in.(${ids.join(',')})`)
      : query.ilike('filename', `%${q}%`);
  }
  const { data: allegati } = await query;
  const mittenti = Array.from(new Set((allegati ?? []).map((a: any) => a.emails?.from_email).filter(Boolean)));

  const totalBytes = (allegati ?? []).reduce((acc, a: any) => acc + (a.size_bytes || 0), 0);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Documenti" subtitle={`${allegati?.length ?? 0} allegati dalle email · ${formatSize(totalBytes)} totali`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="documenti" />
        <main className="pg">
          <form action="/documenti" style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <div className="tb-search" style={{ display: 'flex', maxWidth: 'none', flex: 1, background: 'var(--card)', border: '1px solid var(--bd)' }}>
              <Search size={16} />
              <input name="q" defaultValue={rawQ ?? ''} placeholder="Cerca per email del mittente, nome, oggetto o nome file…" autoFocus={!!rawQ} />
            </div>
            <button className="btn btn-p" type="submit">Cerca</button>
            {q && <Link href="/documenti" className="btn">Azzera</Link>}
          </form>
          {q && (
            <div style={{ fontSize: 13, color: 'var(--t2)', marginBottom: 14 }}>
              <b style={{ color: 'var(--text)' }}>{allegati?.length ?? 0}</b> documenti per “{q}”
              {mittenti.length > 0 && mittenti.length <= 5 && <> · mandati da {mittenti.join(', ')}</>}
            </div>
          )}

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
                        {a.emails?.from_email
                          ? <Link href={`/documenti?q=${encodeURIComponent(a.emails.from_email)}`} title="Tutti i documenti di questo mittente" style={{ color: 'var(--ac)', textDecoration: 'none' }}>{a.emails?.clienti?.nome || a.emails?.from_name || a.emails.from_email}</Link>
                          : '—'}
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
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{q ? `Nessun documento per “${q}”` : 'Nessun documento ancora'}</div>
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
