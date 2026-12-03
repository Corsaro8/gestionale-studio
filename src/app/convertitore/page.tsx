import { NavSidebar, TopBar } from '@/components/NavSidebar';

export default function ConvertitorePage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar title="Convertitore" subtitle="in arrivo" />
      <div style={{ display: 'flex', flex: 1 }}>
        <NavSidebar active="convertitore" />
        <main className="pg">
          <div className="empty" style={{ padding: 50 }}>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>Convertitore file</div>
            Qui potrai trasformare PDF, Word, Excel e immagini da un formato all'altro. In preparazione.
          </div>
        </main>
      </div>
    </div>
  );
}
