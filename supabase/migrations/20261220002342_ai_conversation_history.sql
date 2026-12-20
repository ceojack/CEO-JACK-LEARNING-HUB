create table if not exists public.ai_conversations (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  title text not null check (char_length(title) between 1 and 120),
  mode text not null check (mode in ('general', 'education', 'coding', 'business')),
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint ai_conversations_messages_array check (jsonb_typeof(messages) = 'array'),
  constraint ai_conversations_message_count check (jsonb_array_length(messages) <= 200),
  constraint ai_conversations_messages_size check (octet_length(messages::text) <= 524288)
);

create index if not exists ai_conversations_user_updated_idx
  on public.ai_conversations (user_id, updated_at desc);

alter table public.ai_conversations enable row level security;
revoke all on table public.ai_conversations from anon, authenticated;
grant select, insert, update, delete on table public.ai_conversations to authenticated;

drop policy if exists "Learners manage their own AI conversations" on public.ai_conversations;
create policy "Learners manage their own AI conversations"
  on public.ai_conversations
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

comment on table public.ai_conversations is
  'Private JACK AI conversation history, retained until the account owner deletes it.';
