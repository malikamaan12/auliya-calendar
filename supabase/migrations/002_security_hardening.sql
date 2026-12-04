-- Auliya Calendar & Sunni Companion — Migration 002: Security & Concurrency Hardening
-- Idempotent upgrade script for deployments that already applied 001_initial_schema.sql.

-- 1. Lock handle_new_user() to always assign 'member'
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role, title, city)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    'member',
    'Sanctuary Member',
    coalesce(nullif(trim(new.raw_user_meta_data->>'city'), ''), 'Global')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- 2. Replace permissive RLS policies with strict least-privilege policies
drop policy if exists "profiles_update_self_safe" on public.profiles;
create policy "profiles_update_self_safe" on public.profiles
  for update using (auth.uid() = id and status = 'active')
  with check (
    auth.uid() = id
    and status = 'active'
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and status = (select p.status from public.profiles p where p.id = auth.uid())
    and xp = (select p.xp from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "auliya_insert_contributors" on public.auliya_records;
create policy "auliya_insert_contributors" on public.auliya_records
  for insert with check (
    public.current_user_role() in ('super_admin', 'editor')
    or (
      public.current_user_role() = 'creator'
      and created_by_user_id = auth.uid()::text
      and status in ('Draft', 'Scholarly Verification')
    )
  );

drop policy if exists "auliya_update_rbac" on public.auliya_records;
create policy "auliya_update_rbac" on public.auliya_records
  for update using (
    public.current_user_role() in ('super_admin', 'editor')
    or (public.current_user_role() = 'creator' and created_by_user_id = auth.uid()::text)
  )
  with check (
    public.current_user_role() in ('super_admin', 'editor')
    or (
      public.current_user_role() = 'creator'
      and created_by_user_id = auth.uid()::text
      and status in ('Draft', 'Scholarly Verification')
    )
  );

drop policy if exists "urs_insert_contributors" on public.urs_events;
create policy "urs_insert_contributors" on public.urs_events
  for insert with check (
    public.current_user_role() in ('super_admin', 'editor')
    or (
      public.current_user_role() = 'creator'
      and created_by_user_id = auth.uid()::text
      and status in ('Draft', 'Scholarly Verification')
    )
  );

drop policy if exists "urs_update_rbac" on public.urs_events;
create policy "urs_update_rbac" on public.urs_events
  for update using (
    public.current_user_role() in ('super_admin', 'editor')
    or (public.current_user_role() = 'creator' and created_by_user_id = auth.uid()::text)
  )
  with check (
    public.current_user_role() in ('super_admin', 'editor')
    or (
      public.current_user_role() = 'creator'
      and created_by_user_id = auth.uid()::text
      and status in ('Draft', 'Scholarly Verification')
    )
  );

drop policy if exists "barsi_insert_authenticated" on public.barsi_records;
create policy "barsi_insert_authenticated" on public.barsi_records
  for insert with check (
    auth.uid() is not null
    and owner_user_id = auth.uid()::text
  );

drop policy if exists "barsi_update_owner_or_community_gift" on public.barsi_records;
drop policy if exists "barsi_update_owner_or_moderator" on public.barsi_records;
create policy "barsi_update_owner_or_moderator" on public.barsi_records
  for update using (
    owner_user_id = auth.uid()::text
    or public.current_user_role() in ('super_admin', 'editor')
  )
  with check (
    owner_user_id = auth.uid()::text
    or public.current_user_role() in ('super_admin', 'editor')
  );

drop policy if exists "audit_insert_authenticated" on public.audit_logs;
drop policy if exists "audit_insert_staff_verified" on public.audit_logs;
create policy "audit_insert_staff_verified" on public.audit_logs
  for insert with check (
    auth.uid() is not null
    and public.current_user_role() in ('super_admin', 'editor', 'creator')
    and actor_id = auth.uid()::text
    and actor_role = public.current_user_role()
  );
