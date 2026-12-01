# Deploy checklist — 15 minuti

Quando torni, fai esattamente questi passi.

## Prerequisiti (prepara in parallelo mentre leggi)

- [ ] Account **Supabase** → [supabase.com](https://supabase.com) (gratuito)
- [ ] Account **Vercel** (ce l'hai già)
- [ ] API key **Anthropic** → [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
- [ ] Push del progetto su uno dei tuoi 2 GitHub

## 1. Supabase (5 min)

1. **Nuovo progetto**: nome `gestionale-studio`, regione **Frankfurt (eu-central-1)**, password DB che salvi nel password manager
2. **SQL Editor** → nuova query → copia incolla `supabase/migrations/001_schema.sql` → **Run**
3. Stessa cosa con `002_rls.sql` e `003_functions.sql`
4. **Project Settings → API**: copia `URL`, `anon public key`, `service_role` (segreta)
5. **Authentication → Providers → Email**: attiva Email, **disattiva** "Confirm email", attiva Magic Link
6. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` per ora, dopo il deploy cambialo
   - Redirect URLs: aggiungi `http://localhost:3000/auth/callback` e `https://*.vercel.app/auth/callback`

## 2. Chiavi locali (1 min)

In terminale:

```bash
openssl rand -base64 32       # → IMAP_ENCRYPTION_KEY
openssl rand -hex 32          # → CRON_SECRET
```

Salva entrambe.

## 3. Vercel (5 min)

1. Nuovo progetto → importa il repo GitHub
2. **Framework**: Next.js (auto-rilevato)
3. **Environment Variables** (tutte Production + Preview + Development):

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ANTHROPIC_API_KEY=sk-ant-...
IMAP_ENCRYPTION_KEY=<quella generata>
CRON_SECRET=<quello generato>
NEXT_PUBLIC_SITE_URL=https://<il-tuo-dominio>.vercel.app
```

4. **Deploy**
5. Dopo deploy, torna su Supabase → Auth → URL Configuration → aggiorna Site URL con `https://<dominio>.vercel.app`

## 4. Primo accesso (2 min)

1. Vai su `https://<dominio>.vercel.app/login`
2. Metti la tua email, ricevi link, clicca → sei dentro come admin
3. Vai in `/impostazioni`
4. **Aggiungi casella principale (IMAP)**:
   - Email: `maurizio@rmnet.it`
   - Server IMAP: quello che hai preso da Outlook del papà
   - Porta: 993
   - SMTP e porta 587
   - Password: quella del webmail rmnet
   - Clicca "Aggiungi"
5. **Aggiungi PEC**: selettore provider → scegli (Aruba/Legalmail/…) → email e password → "Aggiungi"
6. Fai accedere il collaboratore con la sua email su `/login` → verrà creato come "membro"

## 5. Prima sincronizzazione (2 min)

Vercel Cron parte entro 5 min dal primo deploy. Per forzarla subito:

```bash
curl https://<dominio>.vercel.app/api/cron/fetch-emails?kind=imap \
  -H "Authorization: Bearer <CRON_SECRET>"
```

Poi:
```bash
curl https://<dominio>.vercel.app/api/cron/fetch-emails?kind=pec \
  -H "Authorization: Bearer <CRON_SECRET>"
```

Le ultime 30 giorni di email verranno fetched, classificate e salvate. Poi `/` mostra la dashboard reale.

## Note

- **Storico oltre 30 giorni**: dopo il primo giro, modifica temporaneamente il parametro `sinceDays` nel file `src/app/api/cron/fetch-emails/route.ts` da `30` a `365` e redeploya per fare l'import dello storico annuale. Poi rimettilo a `30`.
- **Analisi stile**: la prima volta devi chiamare manualmente la funzione `buildStyleProfile` — aggiungi una pagina di admin o un bottone. Va in roadmap per prossima iterazione.
- **Dominio custom**: Vercel → Settings → Domains → aggiungi `studio.cognome.it` e segui le istruzioni DNS.

## Problemi comuni

- **"IMAP_ENCRYPTION_KEY deve essere 32 byte"**: usa `openssl rand -base64 32`, deve dare esattamente 44 caratteri base64 (= 32 byte decodificati)
- **IMAP connection refused**: verifica porta/host. Prova 993 SSL prima, 143 STARTTLS poi.
- **PEC Aruba "AUTH disabled"**: Aruba a volte richiede di abilitare IMAP dal pannello della PEC. Loggati su webmail Aruba → impostazioni → attiva IMAP.
- **Magic link non arriva**: controlla spam. Oppure cambia SMTP in Supabase → Authentication → Email Templates → Custom SMTP (puoi usare la stessa IMAP di rmnet).
