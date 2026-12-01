-- ============================================================================
-- FUNZIONI UTILI PER L'APP
-- ============================================================================

-- Match automatico cliente da email mittente
create or replace function public.trova_cliente_da_email(email_mittente text)
returns uuid
language sql
stable
as $$
  select id from public.clienti
  where email_mittente = any(email_patterns)
     or email_mittente ilike any(array(
       select '%' || pattern from unnest(email_patterns) pattern where pattern like '@%'
     ))
  limit 1;
$$;

-- Dashboard "Oggi": contatori
create or replace function public.dashboard_oggi(uid uuid default auth.uid())
returns table (
  azioni_da_fare int,
  scadenze_oggi int,
  email_nuove int,
  email_con_bozza int,
  documenti_da_registrare int,
  pec_urgenti int
)
language sql
stable
as $$
  select
    (select count(*) from public.tasks where stato in ('da_fare','in_lavorazione'))::int,
    (select count(*) from public.scadenze where data_scadenza = current_date and completata = false)::int,
    (select count(*) from public.emails where stato = 'nuovo' and received_at::date = current_date)::int,
    (select count(*) from public.bozze where stato = 'generata')::int,
    (select count(*) from public.emails where categoria = 'documenti' and stato = 'nuovo')::int,
    (select count(*) from public.emails where categoria = 'pec_enti' and urgenza = 'alta' and stato = 'nuovo')::int;
$$;

-- Ricerca testuale su email per RAG bozze
create or replace function public.search_sent_emails_similar(
  query_text text,
  from_user uuid,
  limit_n int default 10
)
returns table (
  id uuid,
  subject text,
  body_plain text,
  sent_at timestamptz,
  rank real
)
language sql
stable
as $$
  select
    e.id, e.subject, e.body_plain, e.sent_at,
    ts_rank(e.body_tsv, websearch_to_tsquery('italian', query_text)) as rank
  from public.emails e
  join public.email_accounts a on a.id = e.account_id
  where a.user_id = from_user
    and e.direction = 'out'
    and e.body_tsv @@ websearch_to_tsquery('italian', query_text)
  order by rank desc, e.sent_at desc
  limit limit_n;
$$;

-- Promesse aperte di oggi (promesse fatte che scadono oggi/ieri)
create or replace function public.promesse_da_mantenere()
returns table (
  id uuid,
  promessa text,
  cliente_nome text,
  scadenza_stimata timestamptz,
  giorni_scaduta int
)
language sql
stable
as $$
  select
    p.id, p.promessa, c.nome, p.scadenza_stimata,
    greatest(0, (current_date - p.scadenza_stimata::date))::int
  from public.promesse_in_uscita p
  left join public.clienti c on c.id = p.cliente_id
  where p.stato = 'aperta'
    and p.scadenza_stimata::date <= current_date + interval '1 day'
  order by p.scadenza_stimata asc;
$$;
