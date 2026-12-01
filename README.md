# Gestionale Studio Commercialista

App Next.js per gestire email, scadenze, bozze di risposta e clienti di uno studio commercialista. Legge email da caselle IMAP (ordinarie + PEC), le classifica con Claude Haiku, estrae scadenze e promesse, e genera bozze di risposta nel tuo stile con Claude Sonnet.

## Stack

- **Next.js 15** (App Router, React Server Components) su **Vercel**
- **Supabase** (Postgres + Auth magic-link + Storage)
- **Claude API** (`@anthropic-ai/sdk`): Haiku per classificazione, Sonnet per bozze
- **imapflow** per connessioni IMAP
- **nodemailer** per SMTP
- **mailparser** per parsing email

## Deploy in 15 minuti

### 1. Supabase

1. Vai su [supabase.com](https://supabase.com) → nuovo progetto, regione **Frankfurt (eu-central-1)**
2. Project settings → **Database** → copia `Connection string` (quella diretta, non pooler)
3. Project settings → **API** → copia:
   - `Project URL` → sarà `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → sarà `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` (⚠️ segreta) → sarà `SUPABASE_SERVICE_ROLE_KEY`
4. SQL Editor → esegui in ordine:
   - `supabase/migrations/001_schema.sql`
   - `supabase/migrations/002_rls.sql`
   - `supabase/migrations/003_functions.sql`
5. Authentication → Providers → **Email**: attiva, disattiva "Confirm email", attiva "Magic Link"
6. Authentication → URL Configuration:
   - Site URL: il tuo dominio Vercel (es. `https://gestionale-studio.vercel.app`)
   - Redirect URLs: aggiungi `https://<dominio>/auth/callback`

### 2. Anthropic API

1. Vai su [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
2. Crea una nuova API key chiamata `gestionale-studio`
3. Copiala → sarà `ANTHROPIC_API_KEY`

### 3. Chiave di cifratura password IMAP

Genera una chiave random:
```bash
openssl rand -base64 32
```
Copiala → sarà `IMAP_ENCRYPTION_KEY`. **Non perderla** (altrimenti perdi l'accesso alle password IMAP salvate).

### 4. Vercel

1. Push del repo su GitHub
2. Importa il repo su Vercel
3. Settings → Environment Variables → aggiungi tutte quelle in `.env.example`
4. Settings → Cron Jobs → è già configurato in `vercel.json` (ogni 5 min per IMAP, ogni 2 min per PEC)
5. Deploy

### 5. Primo utente

1. Apri `https://<tuo-dominio>/login`
2. Scrivi la tua email, ricevi link magico, entra
3. Vai in `/impostazioni` → aggiungi la casella IMAP rmnet.it e le PEC
4. La prima sincronizzazione estrarrà lo storico degli ultimi 30 giorni (poi 1 anno in batch)

## Comandi locali

```bash
pnpm install
cp .env.example .env.local   # riempi le variabili
pnpm dev                     # http://localhost:3000
pnpm build                   # build di produzione
```

## Struttura principale

```
src/
  app/
    page.tsx                      # Oggi (homepage)
    kanban/page.tsx               # Scadenze Kanban
    email/[id]/page.tsx           # Dettaglio email + bozza
    impostazioni/page.tsx         # IMAP, PEC, utenti, AI
    login/page.tsx                # Magic link
    auth/callback/route.ts        # Callback Supabase auth
    api/
      cron/fetch-emails/route.ts  # Chiamato da Vercel Cron
      bozza/generate/route.ts     # Genera bozza con Claude
      test-connection/route.ts    # Test IMAP credentials
  lib/
    supabase/{client,server}.ts   # Client Supabase
    imap-service.ts               # Connettore IMAP (imapflow)
    pec-providers.ts              # Preset IMAP per provider PEC
    claude-classifier.ts          # Haiku classifier + estrazione entità
    claude-bozza.ts               # Sonnet bozza generator + RAG
    style-profile.ts              # Analisi stile email utente
    promesse-extractor.ts         # Estrae promesse da email in uscita
    crypto.ts                     # Cifratura password IMAP
    types.ts                      # Tipi TypeScript
supabase/
  migrations/                     # Schema SQL
vercel.json                       # Cron jobs
```

## Costi stimati

Per uno studio con ~200 email/giorno totali (ordinarie + PEC):

- **Supabase**: piano Free fino a 500MB DB e 2GB storage. Se cresce, Pro €25/mese.
- **Vercel**: piano Hobby gratuito copre ampiamente.
- **Anthropic API**:
  - Classificazione Haiku: ~€3/mese
  - Bozze Sonnet (50/giorno): ~€20/mese
  - Setup iniziale (analisi storico): una tantum ~€10
- **Totale operativo**: ~€25-30/mese + Supabase Pro quando serve.

## Sicurezza

- Password IMAP cifrate AES-256-GCM lato server con `IMAP_ENCRYPTION_KEY`
- Row Level Security su tutte le tabelle: ogni utente vede solo i dati del proprio studio
- Service role key usata SOLO lato server (cron, API)
- Tutte le chiamate Claude hanno timeout e rate limiting
- CORS ristretto al dominio dell'app
