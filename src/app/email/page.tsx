import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';

export const dynamic = 'force-dynamic';

const CATEGORIE: { k: string; label: string; color: string }[] = [
  { k: 'pec_enti', label: 'PEC / Enti pubblici', color: 'var(--red)' },
  { k: 'documenti', label: 'Documenti da registrare', color: 'var(--t2)' },
  { k: 'consulenza', label: 'Richiesta consulenza', color: 'var(--ac)' },
  { k: 'scadenza_fiscale', label: 'Scadenze fiscali', color: 'var(--yl)' },
  { k: 'amministrazione', label: 'Amministrazione', color: 'var(--t2)' },
  { k: 'nuovo_cliente', label: 'Nuovo cliente', color: 'var(--grn)' },
  { k: 'spam', label: 'Spam / Newsletter', color: 'var(--t3)' },
];

export default async function EmailListPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const sb = await supabaseServer();

  let q = sb.from('emails').select('id, subject, from_name, from_email, received_at, categoria, urgenza, cliente_id, clienti(nome), stato').eq('direction', 'in').order('received_at', { ascending: false }).limit(100);
  if (cat) q = q.eq('categoria', cat);
  const { data: emails } = await q;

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
          <Link href="/email" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: 6, fontSize: 13, color: !cat ? 'var(--text)' : 'var(--t2)', background: !cat ? 'var(--sub2)' : 'transparent', textDecoration: 'none' }}>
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

        <main style={{ flex: 1, overflowY: 'auto' }}>
          {emails?.length === 0 && (
            <div style={{ padding: 40, color: 'var(--t3)', textAlign: 'center' }}>
              Nessuna email ancora. Configura una casella in Impostazioni.
            </div>
          )}
          {emails?.map((e: any) => (
            <Link key={e.id} href={`/email/${e.id}`} style={{ display: 'block', padding: '14px 24px', borderBottom: '1px solid var(--bd)', textDecoration: 'none', color: 'inherit' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{e.from_name || e.from_email}</span>
                <span style={{ fontSize: 11, color: 'var(--t3)' }}>{new Date(e.received_at).toLocaleDateString('it-IT')}</span>
              </div>
              <div style={{ fontSize: 13, marginBottom: 6 }}>{e.subject}</div>
              <div style={{ display: 'flex', gap: 8, fontSize: 11, color: 'var(--t3)' }}>
                {e.clienti?.nome && <span style={{ background: 'var(--sub2)', padding: '2px 7px', borderRadius: 4 }}>{e.clienti.nome}</span>}
                {e.urgenza === 'alta' && <span style={{ background: 'var(--rbg)', color: 'var(--red)', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>urgente</span>}
              </div>
            </Link>
          ))}
        </main>
      </div>
    </div>
  );
}
