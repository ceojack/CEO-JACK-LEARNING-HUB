create table if not exists public.learner_warnings (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references auth.users(id) on delete cascade,
  issued_by uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 3 and 120),
  message text not null check (char_length(message) between 3 and 2000),
  severity text not null default 'warning' check (severity in ('notice', 'warning', 'urgent')),
  status text not null default 'active' check (status in ('active', 'resolved')),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists learner_warnings_learner_status_created_idx
  on public.learner_warnings (learner_id, status, created_at desc);

alter table public.learner_warnings enable row level security;
revoke all on table public.learner_warnings from public, anon;
grant select on table public.learner_warnings to authenticated;

drop policy if exists "Learners can read their own warnings" on public.learner_warnings;
create policy "Learners can read their own warnings"
  on public.learner_warnings for select to authenticated
  using (learner_id = (select auth.uid()) and (select private.can_access_account_data()));
