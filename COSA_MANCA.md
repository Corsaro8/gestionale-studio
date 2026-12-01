# Cosa manca al v1 (roadmap)

Il progetto è deployabile e funzionale ma per essere "pronto per il papà" al 100% mancano alcuni pezzi che aggiungiamo dopo il tuo feedback.

## Funzionanti ora

- Login magic-link (qualsiasi email)
- Aggiunta casella IMAP + PEC (preset per Aruba, Legalmail, PosteCert, Namirial, Register)
- Cron automatico ogni 5 min (IMAP) e 2 min (PEC)
- Classificazione email con Haiku: categoria, urgenza, cliente, sintesi, scadenza estratta
- Estrazione task automatica dalle email
- Estrazione scadenze dalle PEC
- Estrazione promesse dalle email in uscita ("ti mando entro X")
- Generazione bozze di risposta con Sonnet (RAG su email passate)
- Dashboard "Oggi" con KPI, task, scadenze 7gg, promesse da mantenere
- Lista email filtrabile per categoria
- Dettaglio email con pulsante "Genera bozza" + "Invia risposta"
- Kanban scadenze per stato
- Impostazioni per gestire caselle + utenti

## Da fare prossima iterazione

### Alta priorità
- [ ] **Pagina Clienti** (lista + dettaglio 360°: timeline email, documenti, scadenze, importi)
- [ ] **Bottone "Analizza il mio stile"** in impostazioni che chiama `buildStyleProfile` (ora è una funzione interna)
- [ ] **Auto-run analisi stile** dopo il primo fetch di 50+ email in uscita
- [ ] **Download allegati** (ora salviamo metadata ma non il file su Storage)
- [ ] **Match automatico cliente** quando email viene da un dominio noto (già c'è la funzione RPC, va collegata)
- [ ] **Drag & drop** sul Kanban per cambiare stato task
- [ ] **Theme toggle** light/dark lato client (schema CSS già pronto)

### Media priorità
- [ ] **Scheda cliente** completa con tabs (email, documenti, scadenze, note)
- [ ] **Pagina Documenti**: tutti gli allegati raggruppati per cliente/mese, export zip
- [ ] **Scadenzario mensile** (vista calendario, non solo lista)
- [ ] **Scadenze fiscali fisse** pre-popolate (F24 ogni 16, LIPE trimestrale, ecc) — SQL seeder
- [ ] **Vista "Riepilogo di oggi"** generata con Sonnet (il bottone in alto nella mockup)
- [ ] **Assegnazione task** tra utenti (M/X)
- [ ] **Notifiche push** via Pusher o similar quando arriva PEC urgente
- [ ] **Export CSV** per gestionale fiscale (TeamSystem, Fatture in Cloud)

### Bassa priorità
- [ ] Dark mode persistente (cookie preferenza)
- [ ] Ricerca full-text nelle email
- [ ] Settings avanzate (frequenza cron per casella, filtri)
- [ ] Audit log delle azioni utenti
- [ ] Multi-studio (per ora è single-tenant)
- [ ] App mobile PWA

## Integrazioni future

- **TeamSystem / Fatture in Cloud / Profis**: API dei gestionali fiscali per export registrazioni
- **Agenzia Entrate**: cassetto fiscale via SDI
- **WhatsApp Business**: alert per PEC urgenti al cellulare
- **Google Calendar / Outlook Calendar**: sync bidirezionale scadenze
