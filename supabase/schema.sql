-- ============================================================================
-- Hearth & Beam: leads table + Row Level Security
--
-- Run in the Supabase dashboard → SQL Editor → New query → Run.
-- Safe to re-run: every statement is idempotent.
--
-- Access model
--   anon (website visitors)       → INSERT only (submit an estimate / enquiry)
--   authenticated (staff users)   → SELECT and UPDATE
--   nobody via the API            → DELETE (do it from the dashboard if needed)
--
-- IMPORTANT: "authenticated" means *any* signed-in user. Turn OFF public
-- sign-ups (Authentication → Sign In / Providers → "Allow new users to sign up")
-- and create staff accounts yourself, or anyone could register and read leads.
-- ============================================================================

create table if not exists public.leads (
  id            uuid        primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text        not null check (char_length(name) between 1 and 120),
  email         text        not null check (
                              char_length(email) <= 254
                              and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
                            ),
  phone         text        check (char_length(phone) <= 40),
  service       text        not null check (service in ('kitchen', 'bathroom', 'basement', 'addition')),
  estimate_min  integer     check (estimate_min >= 0),
  estimate_max  integer     check (estimate_max >= 0),
  status        text        not null default 'new'
                            check (status in ('new', 'contacted', 'won', 'lost')),
  notes         text        check (char_length(notes) <= 2000),
  answers       jsonb,

  constraint leads_estimate_range_valid
    check (estimate_min is null or estimate_max is null or estimate_min <= estimate_max),
  constraint leads_answers_valid
    check (answers is null or (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 4096))
);

-- Upgrades a table created before the answers column existed
-- (same as supabase/migrations/002_lead_answers.sql).
alter table public.leads add column if not exists answers jsonb;
alter table public.leads drop constraint if exists leads_answers_valid;
alter table public.leads
  add constraint leads_answers_valid
  check (answers is null or (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 4096));

comment on table public.leads is 'Estimate requests and enquiries submitted from the public website.';
comment on column public.leads.notes is 'Message the visitor wrote in the estimate form.';
comment on column public.leads.answers is 'Estimate widget answers keyed by step id (see widget/configs/hearth-and-beam.js).';

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx     on public.leads (status);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.leads enable row level security;

-- Table privileges (RLS policies below are applied on top of these).
-- Visitors may only write the columns a form would send. id, created_at and
-- status always come from the defaults.
revoke all on table public.leads from anon, authenticated;

grant insert (name, email, phone, service, estimate_min, estimate_max, notes, answers)
  on table public.leads to anon, authenticated;

grant select, update on table public.leads to authenticated;

-- Anyone (signed in or not) can submit a lead.
drop policy if exists "Anyone can submit a lead" on public.leads;
create policy "Anyone can submit a lead"
  on public.leads
  for insert
  to anon, authenticated
  with check (status = 'new');

-- Only signed-in staff can read leads.
drop policy if exists "Staff can read leads" on public.leads;
create policy "Staff can read leads"
  on public.leads
  for select
  to authenticated
  using (true);

-- Only signed-in staff can update leads (status, notes, estimates…).
drop policy if exists "Staff can update leads" on public.leads;
create policy "Staff can update leads"
  on public.leads
  for update
  to authenticated
  using (true)
  with check (true);

-- No DELETE policy: deletes through the API are denied for everyone.

-- ---------------------------------------------------------------------------
-- Inserting from the public site (js/estimate-submit.js does this)
--
-- Visitors can't SELECT, so don't ask for the inserted row back:
--
--   await supabase.from('leads').insert({ name, email, phone, service,
--     estimate_min, estimate_max, notes, answers });  // ✅ works
--
--   await supabase.from('leads').insert({...}).select(); // ❌ fails for anon
-- ---------------------------------------------------------------------------

-- Make the API (PostgREST) see schema changes right away.
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- Optional: sample rows for testing the portal (uncomment to use)
-- ---------------------------------------------------------------------------
-- insert into public.leads (name, email, phone, service, estimate_min, estimate_max, status, notes) values
--   ('Maya Thompson', 'maya.thompson@example.com', '(503) 555-0187', 'kitchen',  55000,  75000, 'new',       'Wants to open the wall to the dining room.'),
--   ('Grace Kim',     'grace.kim@example.com',     '(503) 555-0135', 'kitchen',  70000,  95000, 'contacted', 'Consult booked for Thursday.'),
--   ('Lily Chen',     'lily.chen@example.net',     '(971) 555-0166', 'bathroom', 30000,  42000, 'won',       'Deposit received.'),
--   ('Leo Nakamura',  'leo.nakamura@example.net',  null,             'basement', 30000,  40000, 'lost',      'Budget below scope.');
