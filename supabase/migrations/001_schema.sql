-- ============================================================================
-- GESTIONALE STUDIO COMMERCIALISTA - SCHEMA
-- ============================================================================

-- Enabling extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ============================================================================
-- USERS (extends auth.users)
-- ============================================================================
create table public.profili_utente (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nome text,
  ruolo text not null default 'membro' check (ruolo in ('admin','membro')),
  initials text,
  avatar_color text default '#1e3a5f',
  created_at timestamptz default now()
);

-- ============================================================================
-- EMAIL ACCOUNTS (IMAP + PEC configured by users)
-- ============================================================================
create table public.email_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profili_utente(id) on delete cascade,
  nome text not null,                               -- "Casella studio", "PEC Aruba", ecc
  tipo text not null check (tipo in ('imap','pec')),
  provider text,                                    -- 'rmnet', 'aruba', 'legalmail', 'infocert', 'postecert', 'altro'
  email text not null,
  imap_host text not null,
  imap_port int not null default 993,
  smtp_host text not null,
  smtp_port int not null default 587,
  encryption text not null default 'ssl' check (encryption in ('ssl','starttls','none')),
  password_encrypted text not null,                 -- AES-256-GCM
  attivo boolean default true,
  last_sync_at timestamptz,
  last_uid_seen bigint default 0,
  sync_interval_minutes int default 5,
  historical_import_done boolean default false,
  historical_import_until date,                     -- fino a che data abbiamo caricato lo storico
  created_at timestamptz default now()
);
create index on public.email_accounts(user_id, attivo);

-- ============================================================================
-- CLIENTI
-- ============================================================================
create table public.clienti (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  piva text,
  cf text,
  email_patterns text[] default '{}',               -- array di email o pattern per auto-match
  regime_fiscale text,
  note text,
  created_at timestamptz default now(),
  created_by uuid references public.profili_utente(id),
  archived boolean default false
);
create index on public.clienti(nome);
create index on public.clienti using gin(email_patterns);

-- ============================================================================
-- EMAILS
-- ============================================================================
create table public.emails (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.email_accounts(id) on delete cascade,
  message_id text,                                  -- Message-ID header
  uid bigint,                                       -- IMAP UID
  subject text,
  from_name text,
  from_email text,
  to_emails text[] default '{}',
  cc_emails text[] default '{}',
  sent_at timestamptz,
  received_at timestamptz default now(),
  body_plain text,
  body_html text,
  body_tsv tsvector generated always as (
    to_tsvector('italian', coalesce(subject,'') || ' ' || coalesce(body_plain,''))
  ) stored,
  direction text not null default 'in' check (direction in ('in','out')),
  cliente_id uuid references public.clienti(id) on delete set null,

  -- Classificazione AI
  categoria text check (categoria in (
    'pec_enti','documenti','consulenza','scadenza_fiscale',
    'amministrazione','nuovo_cliente','spam','altro'
  )),
  urgenza text check (urgenza in ('alta','media','bassa')),
  sintesi text,
  azione_suggerita text,
  classification_raw jsonb,                         -- Full Claude response
  classified_at timestamptz,
  classified_by_model text,

  -- Stato operativo
  assigned_to uuid references public.profili_utente(id),
  stato text default 'nuovo' check (stato in (
    'nuovo','in_corso','in_attesa','risposto','archiviato','delegato'
  )),
  letta boolean default false,

  created_at timestamptz default now()
);
create index on public.emails(account_id, received_at desc);
create index on public.emails(cliente_id);
create index on public.emails(categoria, urgenza) where stato = 'nuovo';
create index on public.emails using gin(body_tsv);
create unique index on public.emails(account_id, uid) where uid is not null;
create unique index on public.emails(message_id) where message_id is not null;

-- ============================================================================
-- ATTACHMENTS
-- ============================================================================
create table public.allegati (
  id uuid primary key default gen_random_uuid(),
  email_id uuid not null references public.emails(id) on delete cascade,
  filename text not null,
  content_type text,
  size_bytes int,
  storage_path text,                                -- path su supabase storage
  extracted_data jsonb,                             -- per fatture: num, importo, data
  created_at timestamptz default now()
);
create index on public.allegati(email_id);

-- ============================================================================
-- TASKS (azioni derivate da email o standalone)
-- ============================================================================
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  titolo text not null,
  descrizione text,
  email_id uuid references public.emails(id) on delete set null,
  cliente_id uuid references public.clienti(id) on delete set null,
  categoria text,
  stato text not null default 'da_fare' check (stato in (
    'da_fare','in_lavorazione','in_attesa','pronto','chiuso'
  )),
  urgenza text default 'media' check (urgenza in ('alta','media','bassa')),
  scadenza timestamptz,
  assigned_to uuid references public.profili_utente(id),
  created_at timestamptz default now(),
  created_by uuid references public.profili_utente(id),
  closed_at timestamptz,
  closed_by uuid references public.profili_utente(id)
);
create index on public.tasks(stato, scadenza);
create index on public.tasks(cliente_id);
create index on public.tasks(assigned_to, stato);

-- ============================================================================
-- SCADENZE (calendario unificato: fiscali + estratte da email + promesse)
-- ============================================================================
create table public.scadenze (
  id uuid primary key default gen_random_uuid(),
  titolo text not null,
  descrizione text,
  cliente_id uuid references public.clienti(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  email_id uuid references public.emails(id) on delete set null,
  data_scadenza date not null,
  tipo text not null default 'altro' check (tipo in (
    'fiscale_fissa','pec_scadenza','promessa','appuntamento','altro'
  )),
  urgenza text default 'media',
  importo numeric(12,2),
  completata boolean default false,
  completata_at timestamptz,
  created_at timestamptz default now()
);
create index on public.scadenze(data_scadenza) where completata = false;
create index on public.scadenze(cliente_id, data_scadenza);

-- ============================================================================
-- BOZZE (draft replies generated by Claude)
-- ============================================================================
create table public.bozze (
  id uuid primary key default gen_random_uuid(),
  email_id uuid not null references public.emails(id) on delete cascade,
  testo text not null,
  modello text not null,                            -- es: 'claude-sonnet-5-5'
  prompt_version text default 'v1',
  style_chips text[] default '{}',                  -- ["cordiale", "firma Maurizio"]
  fonti_usate text[] default '{}',                  -- descrizione fonti RAG
  stato text default 'generata' check (stato in (
    'generata','modificata','inviata','scartata'
  )),
  testo_inviato text,                               -- cosa è stato effettivamente inviato
  generated_at timestamptz default now(),
  sent_at timestamptz,
  sent_by uuid references public.profili_utente(id)
);
create index on public.bozze(email_id);

-- ============================================================================
-- STYLE PROFILE (per utente, estratto dalle email in uscita)
-- ============================================================================
create table public.style_profile (
  user_id uuid primary key references public.profili_utente(id) on delete cascade,
  apertura text,                                    -- es: "Ciao <nome>,"
  chiusura text,                                    -- es: "A presto, Maurizio"
  firma text,
  tono text,                                        -- "cordiale", "diretto", ecc
  lunghezza_media_parole int,
  frasi_ricorrenti text[],
  evita text[],                                     -- cose che NON scrive mai
  profile_json jsonb,                               -- blob completo
  email_count_analyzed int default 0,
  last_analyzed_at timestamptz,
  updated_at timestamptz default now()
);

-- ============================================================================
-- PROMESSE IN USCITA (estratte dalle email che l'utente invia)
-- ============================================================================
create table public.promesse_in_uscita (
  id uuid primary key default gen_random_uuid(),
  email_id uuid not null references public.emails(id) on delete cascade,
  cliente_id uuid references public.clienti(id) on delete set null,
  promessa text not null,                           -- testo della promessa
  scadenza_stimata timestamptz,
  stato text default 'aperta' check (stato in ('aperta','mantenuta','ritardo','annullata')),
  mantenuta_email_id uuid references public.emails(id),
  created_at timestamptz default now()
);
create index on public.promesse_in_uscita(stato, scadenza_stimata);

-- ============================================================================
-- SYNC LOGS
-- ============================================================================
create table public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.email_accounts(id) on delete cascade,
  started_at timestamptz default now(),
  ended_at timestamptz,
  emails_fetched int default 0,
  emails_classified int default 0,
  bozze_generated int default 0,
  success boolean,
  error_message text
);
create index on public.sync_logs(account_id, started_at desc);

-- ============================================================================
-- TRIGGER: auto-create profilo on auth signup
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profili_utente (id, email, nome, initials, ruolo)
  values (
    new.id,
    new.email,
    split_part(new.email, '@', 1),
    upper(substring(split_part(new.email, '@', 1), 1, 1)),
    -- First user is admin
    case when (select count(*) from public.profili_utente) = 0 then 'admin' else 'membro' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
