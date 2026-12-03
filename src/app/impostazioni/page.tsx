import { supabaseServer } from '@/lib/supabase/server';
import { NavSidebar, TopBar } from '@/components/NavSidebar';
import { PEC_PRESETS } from '@/lib/pec-providers';
import { addEmailAccount, deleteEmailAccount } from './actions';

export const dynamic = 'force-dynamic';

export default async function ImpostazioniPage() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data: accounts } = await sb.from('email_accounts').select('*').order('created_at');
  const { data: utenti } = await sb.from('profili_utente').select('*');

  const imapAccounts = accounts?.filter(a => a.tipo === 'imap') ?? [];
  const pecAccounts = accounts?.filter(a => a.tipo === 'pec') ?? [];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Impostazioni" subtitle="connessioni, utenti, AI" />
      <div style={{ display: 'flex', flex: 1 }}>
        <NavSidebar active="impostazioni" />
        <main style={{ flex: 1, padding: 28, overflowY: 'auto', maxWidth: 900, margin: '0 auto', width: '100%' }}>

          <div style={{ marginBottom: 24 }}>
            <h1 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700 }}>Impostazioni</h1>
            <div style={{ fontSize: 13, color: 'var(--t2)' }}>Collega caselle email, aggiungi utenti, configura l'AI</div>
          </div>

          {/* IMAP accounts (multiple allowed) */}
          <Section title="Caselle email (IMAP/SMTP)" subtitle="Aggiungine quante ne vuoi: rmnet, altre email ordinarie. Le email arrivano tutte insieme nella dashboard.">
            {imapAccounts.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                {imapAccounts.map(a => <AccountRow key={a.id} account={a} />)}
              </div>
            )}
            <AddAccountForm tipo="imap" />
          </Section>

          {/* PEC accounts */}
          <Section title="Caselle PEC" subtitle="Le PEC hanno server dedicati per provider, aggiungine quante ne servono">
            {pecAccounts.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                {pecAccounts.map(a => <AccountRow key={a.id} account={a} />)}
              </div>
            )}
            <AddAccountForm tipo="pec" />
          </Section>

          {/* Utenti */}
          <Section title="Utenti dello studio" subtitle="Chi può accedere al gestionale">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {utenti?.map((u: any) => (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', border: '1px solid var(--bd)', borderRadius: 10 }}>
                  <div style={{ width: 40, height: 40, background: u.ruolo === 'admin' ? 'var(--ac)' : 'var(--sub2)', color: u.ruolo === 'admin' ? '#fff' : 'var(--t2)', borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>{u.initials}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{u.nome || u.email}</div>
                    <div style={{ fontSize: 12, color: 'var(--t2)' }}>{u.email} · {u.ruolo}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, fontSize: 12, color: 'var(--t3)' }}>
              Per invitare un nuovo utente, falla accedere su <code>/login</code> con la sua email. Verrà creato automaticamente come "membro".
            </div>
          </Section>

          {/* AI info */}
          <Section title="Intelligenza artificiale" subtitle="Modelli usati per classificare le email e scrivere le bozze">
            <div style={{ fontSize: 13, color: 'var(--t2)', lineHeight: 1.6 }}>
              <div>Classificazione: <b className="mono">claude-haiku-5-5</b></div>
              <div>Generazione bozze: <b className="mono">claude-sonnet-5-5</b></div>
              <div style={{ marginTop: 10, padding: 12, background: 'var(--sub)', borderRadius: 8, fontSize: 12 }}>
                Chiave API configurata via variabile d'ambiente <code>ANTHROPIC_API_KEY</code>. Per cambiarla, aggiorna la env var su Vercel.
              </div>
            </div>
          </Section>

        </main>
      </div>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section style={{ background: 'var(--card)', border: '1px solid var(--bd)', borderRadius: 12, padding: '22px 24px', marginBottom: 20 }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ margin: '0 0 4px', fontSize: 16, fontWeight: 600 }}>{title}</h2>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--t2)' }}>{subtitle}</div>}
      </div>
      {children}
    </section>
  );
}

function AccountRow({ account }: { account: any }) {
  return (
    <div style={{ padding: '14px 16px', background: 'var(--sub)', border: '1px solid var(--bd)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 10 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{account.email}</div>
        <div style={{ fontSize: 11, color: 'var(--t3)' }}>
          {account.provider ? `${account.provider} · ` : ''}{account.imap_host}:{account.imap_port}
          {account.last_sync_at && ` · ultima sync: ${new Date(account.last_sync_at).toLocaleString('it-IT')}`}
        </div>
      </div>
      <form action={async () => { 'use server'; await deleteEmailAccount(account.id); }}>
        <button type="submit" style={{ padding: '5px 10px', background: 'transparent', color: 'var(--red)', border: '1px solid var(--bd)', borderRadius: 5, fontSize: 11 }}>Rimuovi</button>
      </form>
    </div>
  );
}

function AddAccountForm({ tipo }: { tipo: 'imap' | 'pec' }) {
  return (
    <form action={addEmailAccount} style={{ border: '1px dashed var(--bd)', borderRadius: 10, padding: 16, background: 'var(--sub)' }}>
      <input type="hidden" name="tipo" value={tipo} />
      <div style={{ display: 'grid', gridTemplateColumns: tipo === 'pec' ? '2fr 1fr' : '1fr', gap: 12, marginBottom: 12 }}>
        <Field label="Indirizzo email" name="email" type="email" required placeholder={tipo === 'pec' ? 'nome@pec.esempio.it' : 'nome@rmnet.it'} />
        {tipo === 'pec' && (
          <SelectField label="Provider" name="provider" options={Object.entries(PEC_PRESETS).map(([k, v]) => [k, v.label])} />
        )}
      </div>
      {tipo === 'imap' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
            <Field label="Server IMAP" name="imap_host" required placeholder="imap.rmnet.it" />
            <Field label="Porta IMAP" name="imap_port" type="number" required defaultValue="993" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
            <Field label="Server SMTP" name="smtp_host" required placeholder="smtp.rmnet.it" />
            <Field label="Porta SMTP" name="smtp_port" type="number" required defaultValue="587" />
          </div>
        </>
      )}
      <Field label="Password" name="password" type="password" required />
      <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
        <button type="submit" style={{ padding: '9px 16px', background: 'var(--ac)', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 500 }}>Aggiungi</button>
        <div style={{ fontSize: 11, color: 'var(--t3)', alignSelf: 'center' }}>Password cifrata lato server prima di essere salvata</div>
      </div>
    </form>
  );
}

function Field({ label, name, type = 'text', required, placeholder, defaultValue }: any) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 11, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>{label}</label>
      <input name={name} type={type} required={required} placeholder={placeholder} defaultValue={defaultValue}
        style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--bd)', borderRadius: 7, background: 'var(--card)', color: 'var(--text)', fontSize: 13, fontFamily: 'inherit' }} />
    </div>
  );
}

function SelectField({ label, name, options }: { label: string; name: string; options: [string, string][] }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 11, color: 'var(--t3)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, fontWeight: 600 }}>{label}</label>
      <select name={name} style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--bd)', borderRadius: 7, background: 'var(--card)', color: 'var(--text)', fontSize: 13, fontFamily: 'inherit' }}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
