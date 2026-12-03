import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { EmailStar } from '@/components/email-star';

export const dynamic = 'force-dynamic';

const CATEGORIE: { k: string; label: string; color: string; bg: string }[] = [
  { k: 'consulenza', label: 'Clienti con domande', color: 'var(--ac)', bg: 'var(--ac-weak)' },
  { k: 'documenti', label: 'Fatture e documenti', color: 'var(--grn)', bg: 'var(--gbg)' },
  { k: 'pec_enti', label: 'PEC / Enti', color: 'var(--red)', bg: 'var(--rbg)' },
  { k: 'scadenza_fiscale', label: 'Scadenze importanti', color: 'var(--yl)', bg: 'var(--ybg)' },
  { k: 'nuovo_cliente', label: 'Nuovi clienti', color: 'var(--grn)', bg: 'var(--gbg)' },
  { k: 'amministrazione', label: 'Amministrazione studio', color: 'var(--t2)', bg: 'var(--sub2)' },
  { k: 'spam', label: 'Newsletter / Spam', color: 'var(--t3)', bg: 'var(--sub2)' },
  { k: 'ricevute', label: 'Ricevute di consegna', color: 'var(--t3)', bg: 'var(--sub2)' },
  { k: 'altro', label: 'Altro', color: 'var(--t3)', bg: 'var(--sub2)' },
];

export default async function EmailListPage({ searchParams }: { searchParams: Promise<{ cat?: string; f?: string; q?: string }> }) {
  const { cat, f, q: rawQ } = await searchParams;
  const q = (rawQ ?? '').trim().replace(/[%,()]/g, ' ').trim();
  const sb = await supabaseServer();

  let qq = sb.from('emails').select('id, subject, from_name, from_email, received_at, categoria, urgenza, cliente_id, clienti(nome), stato, letta, importante').eq('direction', 'in').order('received_at', { ascending: false }).limit(100);
  if (cat) qq = qq.eq('categoria', cat);
  else if (!q) qq = qq.or('categoria.is.null,categoria.not.in.(spam,ricevute)');
  if (f === 'unread') qq = qq.eq('letta', false).or('categoria.is.null,categoria.not.in.(spam,ricevute)');
  if (f === 'star') qq = qq.eq('importante', true);
  if (q) qq = qq.or(`from_email.ilike.%${q}%,from_name.ilike.%${q}%,subject.ilike.%${q}%`);
  const { data: emails } = await qq;

  // Count per categoria
  const { data: countsRaw } = await sb.from('emails').select('categoria').eq('direction', 'in').eq('stato', 'nuovo');
  const counts: Record<string, number> = {};
  for (const e of countsRaw ?? []) {
    if (e.categoria) counts[e.categoria] = (counts[e.categoria] ?? 0) + 1;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Email" subtitle={cat ? CATEGORIE.find(c => c.k === cat)?.label : 'Tutte le categorie'} />
      <div style={{ display: 'flex', flex: 1 }}>
        <NavSidebar active="email" />

        <aside style={{ width: 260, background: 'var(--card)', borderRight: '1px solid var(--bd)', padding: '16px 12px' }}>
          <div style={{ fontSize: 10, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '8px 12px 8px', fontWeight: 600 }}>Categorie</div>
          <Link href="/email?f=unread" style={{ display: 'flex', padding: '8px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, color: f === 'unread' ? 'var(--ac)' : 'var(--t2)', background: f === 'unread' ? 'var(--ac-weak)' : 'transparent', textDecoration: 'none' }}>Non lette</Link>
          <Link href="/email?f=star" style={{ display: 'flex', padding: '8px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, color: f === 'star' ? 'var(--ac)' : 'var(--t2)', background: f === 'star' ? 'var(--ac-weak)' : 'transparent', textDecoration: 'none' }}>★ Importanti</Link>
          <Link href="/email" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 6, fontSize: 13, color: !cat && !f ? 'var(--text)' : 'var(--t2)', background: !cat && !f ? 'var(--sub2)' : 'transparent', textDecoration: 'none' }}>
            <span>Tutte</span>
          </Link>
          {CATEGORIE.map(c => (
            <Link key={c.k} href={`/email?cat=${c.k}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 6, fontSize: 13, color: cat === c.k ? 'var(--text)' : 'var(--t2)', background: cat === c.k ? 'var(--sub2)' : 'transparent', textDecoration: 'none' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 6, height: 6, background: c.color, borderRadius: 999 }} />
                {c.label}
              </span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--t3)' }}>{counts[c.k] ?? 0}</span>
            </Link>
          ))}
        </aside>

        <main style={{ flex: 1, minWidth: 0 }}>
          {q && <div style={{ padding: '12px 24px', fontSize: 13, color: 'var(--t2)', borderBottom: '1px solid var(--bd)' }}>Risultati per “{q}” · {emails?.length ?? 0} email · <Link href="/email" className="lnk">azzera</Link></div>}
          {emails?.length === 0 && (
            <div style={{ padding: 40, color: 'var(--t3)', textAlign: 'center' }}>
              Nessuna email ancora. Configura una casella in Impostazioni.
            </div>
          )}
          {emails?.map((e: any) => (
            <Link key={e.id} href={`/email/${e.id}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px 14px 21px', borderBottom: '1px solid var(--bd)', borderLeft: `3px solid ${e.letta ? 'transparent' : 'var(--ac)'}`, background: e.letta ? 'transparent' : 'var(--card)', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: e.letta ? 500 : 700, display: 'flex', alignItems: 'center', gap: 7 }}>{!e.letta && <span style={{ width: 7, height: 7, borderRadius: 99, background: 'var(--ac)' }} />}{e.from_name || e.from_email}</span>
                <span style={{ fontSize: 11, color: 'var(--t3)' }}>{new Date(e.received_at).toLocaleDateString('it-IT')}</span>
              </div>
              <div style={{ fontSize: 13, marginBottom: 6, fontWeight: e.letta ? 400 : 600, color: e.letta ? 'var(--t2)' : 'var(--text)' }}>{e.subject}</div>
              <div style={{ display: 'flex', gap: 8, fontSize: 11, color: 'var(--t3)' }}>
                {(() => { const c = CATEGORIE.find((x) => x.k === e.categoria); return c
                  ? <span style={{ background: c.bg, color: c.color, padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>{c.label}</span>
                  : <span style={{ background: 'var(--sub2)', padding: '2px 7px', borderRadius: 4 }}>da classificare</span>; })()}
                {e.clienti?.nome && <span style={{ background: 'var(--sub2)', padding: '2px 7px', borderRadius: 4 }}>{e.clienti.nome}</span>}
                {e.urgenza === 'alta' && <span style={{ background: 'var(--rbg)', color: 'var(--red)', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>urgente</span>}
              </div>
              </div>
              <EmailStar id={e.id} on={!!e.importante} />
            </Link>
          ))}
        </main>
      </div>
    </div>
  );
}
