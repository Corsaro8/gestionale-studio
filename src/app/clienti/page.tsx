import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';

export const dynamic = 'force-dynamic';

export default async function ClientiPage() {
  const sb = await supabaseServer();
  const { data: clienti } = await sb
    .from('clienti')
    .select('id, nome, piva, email, telefono, note')
    .order('nome');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Clienti" subtitle={`${clienti?.length ?? 0} clienti in archivio`} />
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <NavSidebar active="clienti" />
        <main style={{ flex: 1, padding: '28px 36px', overflowY: 'auto' }}>
          {clienti && clienti.length > 0 ? (
            <div style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 10 }}>
              {clienti.map((c: any, i: number) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 18px', borderBottom: i < clienti.length - 1 ? '1px solid var(--bd)' : 'none' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{c.nome}</div>
                    <div style={{ fontSize: 11, color: 'var(--t3)', marginTop: 2 }}>
                      {[c.piva, c.email, c.telefono].filter(Boolean).join(' · ') || '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: 40, background: 'var(--card)', border: '1px dashed var(--bd)', borderRadius: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Nessun cliente ancora</div>
              <div style={{ fontSize: 13, color: 'var(--t2)', lineHeight: 1.5 }}>
                I clienti vengono creati automaticamente quando arrivano email da nuovi mittenti,<br />
                oppure riconosciuti dall'AI dalle email con P.IVA o ragione sociale.
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
