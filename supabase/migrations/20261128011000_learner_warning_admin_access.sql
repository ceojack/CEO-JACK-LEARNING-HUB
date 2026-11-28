grant select, insert, update on table public.learner_warnings to authenticated;

drop policy if exists "Admins can read learner warnings after MFA" on public.learner_warnings;
create policy "Admins can read learner warnings after MFA"
  on public.learner_warnings for select to authenticated
  using ((select public.is_admin_with_mfa()));

drop policy if exists "Admins can issue learner warnings after MFA" on public.learner_warnings;
create policy "Admins can issue learner warnings after MFA"
  on public.learner_warnings for insert to authenticated
  with check (issued_by = (select auth.uid()) and (select public.is_admin_with_mfa()));

drop policy if exists "Admins can resolve learner warnings after MFA" on public.learner_warnings;
create policy "Admins can resolve learner warnings after MFA"
  on public.learner_warnings for update to authenticated
  using ((select public.is_admin_with_mfa()))
  with check ((select public.is_admin_with_mfa()));
