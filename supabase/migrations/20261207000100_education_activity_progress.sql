create table if not exists public.education_activity_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  class_id text not null check (class_id in (
    'baby-class', 'middle-class', 'top-class',
    'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7',
    'S1', 'S2', 'S3', 'S4', 'S5', 'S6'
  )),
  subject_id text not null check (subject_id ~ '^[a-z0-9-]{2,60}$'),
  activity_id text not null check (activity_id in ('learn', 'practice', 'apply')),
  completed_at timestamptz not null default now(),
  primary key (user_id, class_id, subject_id, activity_id)
);

create index if not exists education_activity_progress_user_class_idx
  on public.education_activity_progress (user_id, class_id, completed_at desc);

alter table public.education_activity_progress enable row level security;
revoke all on table public.education_activity_progress from anon, authenticated;
grant select, insert, update, delete on table public.education_activity_progress to authenticated;

drop policy if exists "Learners can read their education activity progress" on public.education_activity_progress;
create policy "Learners can read their education activity progress"
  on public.education_activity_progress for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Learners can create their education activity progress" on public.education_activity_progress;
create policy "Learners can create their education activity progress"
  on public.education_activity_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Learners can update their education activity progress" on public.education_activity_progress;
create policy "Learners can update their education activity progress"
  on public.education_activity_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Learners can delete their education activity progress" on public.education_activity_progress;
create policy "Learners can delete their education activity progress"
  on public.education_activity_progress for delete to authenticated
  using ((select auth.uid()) = user_id);
