-- ============================================================================
-- 002: store the estimate widget's answers with each lead
--
-- Run once in the Supabase dashboard → SQL Editor → New query → Run.
-- Safe to re-run. supabase/schema.sql already includes this for fresh setups.
--
-- What it does
--   1. Adds leads.answers (jsonb): the widget's answers keyed by step id, e.g.
--      {"service":"kitchen","size":200,"finish":"premium",
--       "extras":["flooring","permits"],"timeline":"standard"}
--   2. Lets visitors (anon) write that column when they submit a lead.
--   3. Keeps the old rules: visitors still can't read leads, and can't set
--      id, created_at or status (those always come from the defaults).
-- ============================================================================

alter table public.leads
  add column if not exists answers jsonb;

comment on column public.leads.answers is 'Estimate widget answers keyed by step id (see widget/configs/hearth-and-beam.js).';

-- Only a JSON object, and small: this column is written by anonymous visitors.
alter table public.leads drop constraint if exists leads_answers_valid;
alter table public.leads
  add constraint leads_answers_valid
  check (answers is null or (jsonb_typeof(answers) = 'object' and pg_column_size(answers) <= 4096));

-- Column-level privilege: visitors may now also write answers. Still no
-- privilege on id, created_at or status, so those can't be set from the API.
grant insert (answers) on table public.leads to anon, authenticated;

-- Insert policy, restated so it is clear what a visitor's row must look like.
drop policy if exists "Anyone can submit a lead" on public.leads;
create policy "Anyone can submit a lead"
  on public.leads
  for insert
  to anon, authenticated
  with check (status = 'new');

-- Make the API (PostgREST) see the new column right away.
notify pgrst, 'reload schema';
