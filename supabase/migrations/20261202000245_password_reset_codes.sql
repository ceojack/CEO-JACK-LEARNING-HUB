create table if not exists public.password_resets (
  email text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  code_hash text,
  expires_at timestamptz not null,
  attempts integer not null default 0 check (attempts between 0 and 3),
  last_sent_at timestamptz not null default now(),
  reset_token_hash text,
  reset_token_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists password_resets_expires_at_idx
  on public.password_resets (expires_at);

alter table public.password_resets enable row level security;

revoke all on table public.password_resets from public, anon, authenticated;
grant all on table public.password_resets to service_role;
