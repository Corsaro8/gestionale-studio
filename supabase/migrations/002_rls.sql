-- ============================================================================
-- ROW LEVEL SECURITY
-- Lo studio è "multi-tenant interno": ogni utente autenticato dello studio
-- vede tutti i dati dello studio. Non implementiamo separazione per studio
-- (studio unico per questa installazione).
-- ============================================================================

alter table public.profili_utente enable row level security;
alter table public.email_accounts enable row level security;
alter table public.clienti enable row level security;
alter table public.emails enable row level security;
alter table public.allegati enable row level security;
alter table public.tasks enable row level security;
alter table public.scadenze enable row level security;
alter table public.bozze enable row level security;
alter table public.style_profile enable row level security;
alter table public.promesse_in_uscita enable row level security;
alter table public.sync_logs enable row level security;

-- Tutti gli utenti autenticati leggono tutto
create policy "authenticated read profili" on public.profili_utente
  for select using (auth.role() = 'authenticated');

create policy "utente aggiorna proprio profilo" on public.profili_utente
  for update using (auth.uid() = id);

create policy "admin aggiorna qualsiasi profilo" on public.profili_utente
  for update using (
    exists (select 1 from public.profili_utente p where p.id = auth.uid() and p.ruolo = 'admin')
  );

-- Email accounts: ogni utente vede solo i propri
create policy "utente vede propri account email" on public.email_accounts
  for all using (auth.uid() = user_id);

-- Clienti: tutti leggono, tutti scrivono (studio condiviso)
create policy "auth read clienti" on public.clienti
  for select using (auth.role() = 'authenticated');
create policy "auth write clienti" on public.clienti
  for insert with check (auth.role() = 'authenticated');
create policy "auth update clienti" on public.clienti
  for update using (auth.role() = 'authenticated');

-- Emails: tutti leggono/aggiornano
create policy "auth all emails" on public.emails
  for all using (auth.role() = 'authenticated');

create policy "auth all allegati" on public.allegati
  for all using (auth.role() = 'authenticated');

create policy "auth all tasks" on public.tasks
  for all using (auth.role() = 'authenticated');

create policy "auth all scadenze" on public.scadenze
  for all using (auth.role() = 'authenticated');

create policy "auth all bozze" on public.bozze
  for all using (auth.role() = 'authenticated');

-- Style profile: ogni utente vede solo il proprio
create policy "utente vede proprio style profile" on public.style_profile
  for all using (auth.uid() = user_id);

create policy "auth read promesse" on public.promesse_in_uscita
  for all using (auth.role() = 'authenticated');

create policy "auth read sync_logs" on public.sync_logs
  for select using (auth.role() = 'authenticated');
