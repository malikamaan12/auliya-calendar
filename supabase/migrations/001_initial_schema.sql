-- Auliya Calendar & Sunni Companion — PostgreSQL / Supabase Migration 001
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard) to provision
-- multi-device auth profiles, RBAC permissions, Auliya/Urs CMS, Barsi Khatm boards,
-- platform config, and SHA-256 chained audit logs with hardened Row-Level Security (RLS).

create extension if not exists "pgcrypto";

-- 1. User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) >= 2),
  email text not null unique,
  role text not null default 'member' check (role in ('super_admin', 'editor', 'creator', 'member')),
  title text not null default 'Sanctuary Member',
  city text not null default 'Global',
  avatar_color text not null default '#A855F7',
  status text not null default 'active' check (status in ('active', 'suspended')),
  xp integer not null default 100 check (xp >= 0),
  preferred_lang text not null default 'en',
  preferred_theme text not null default 'indigo-night',
  progress_jsonb jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

-- Helper: look up current authenticated active user's RBAC role
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and status = 'active' limit 1;
$$;

-- Trigger: auto-create profile when a user signs up via Supabase Auth.
-- SECURITY: Always assign 'member' on public self-registration. Elevated roles
-- ('creator', 'editor', 'super_admin') must be granted explicitly by a super_admin.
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Auliya Allah Directory & Tazkirah CMS
create table if not exists public.auliya_records (
  id text primary key,
  slug text not null unique,
  data_jsonb jsonb not null,
  status text not null default 'Draft' check (status in ('Draft', 'Scholarly Verification', 'Published')),
  review_notes text,
  created_by_user_id text not null,
  created_by_name text not null,
  verified_by_name text,
  updated_at timestamptz not null default now()
);

-- 3. Urs & Sacred Hijri Calendar Events
create table if not exists public.urs_events (
  id text primary key,
  month integer not null check (month between 1 and 12),
  day integer not null check (day between 1 and 30),
  duration_days integer not null default 1,
  title text not null,
  urdu_title text not null default '',
  subtitle text not null default '',
  city text not null default 'Global',
  country text not null default 'Ummah',
  silsila text,
  auliya_id text,
  type text not null default 'urs' check (type in ('urs', 'sacred', 'fasting')),
  recommended_wird text not null default '',
  featured boolean not null default false,
  status text not null default 'Scholarly Verification' check (status in ('Draft', 'Scholarly Verification', 'Published')),
  review_notes text,
  created_by_user_id text not null,
  created_by_name text not null,
  updated_at timestamptz not null default now()
);

-- 4. Barsi & 30-Para Khatm-e-Quran Memorials
create table if not exists public.barsi_records (
  id text primary key,
  owner_user_id text not null,
  owner_name text not null,
  person_name text not null,
  urdu_name text not null default '',
  relation text not null default 'Beloved Marhum / Marhuma',
  hijri_month integer not null check (hijri_month between 1 and 12),
  hijri_day integer not null check (hijri_day between 1 and 30),
  hijri_year integer,
  gregorian_death_date text,
  resting_place_city text not null default '',
  qabrastan_name text not null default '',
  memory_note text not null default '',
  favorite_wird text not null default '',
  visibility text not null default 'private' check (visibility in ('private', 'community')),
  khatm_paras jsonb not null default '{}'::jsonb,
  total_fatiha_count integer not null default 0,
  total_durood_count integer not null default 0,
  total_yasin_count integer not null default 0,
  gift_logs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Modular Platform Config (modules, zakat, gamification, settings)
create table if not exists public.platform_config (
  key text primary key check (key in ('modules', 'zakat', 'gamification', 'settings')),
  value_jsonb jsonb not null,
  updated_at timestamptz not null default now()
);

-- 6. Tamper-Evident Chained Audit Logs
create table if not exists public.audit_logs (
  id text primary key,
  timestamp timestamptz not null default now(),
  actor_id text not null,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  target text not null,
  prev_hash text not null,
  hash text not null
);

-- ============================================================
-- ATOMIC COMMUNITY BARSI RPC FUNCTIONS (CONCURRENCY-SAFE)
-- ============================================================

-- Atomically claim, unclaim (owner/self/moderator only), or reset a 30-Para Khatm cycle
create or replace function public.update_barsi_para(
  p_barsi_id text,
  p_para integer,
  p_reader_name text default null,
  p_action text default 'claim'
)
returns public.barsi_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rec public.barsi_records;
  v_uid text := coalesce(auth.uid()::text, '');
  v_role text := coalesce(public.current_user_role(), '');
  v_is_privileged boolean;
  v_key text;
  v_existing_reader text;
  v_clean_reader text;
begin
  select * into v_rec from public.barsi_records where id = p_barsi_id for update;
  if not found then
    raise exception 'Barsi record not found';
  end if;

  v_is_privileged := (v_uid <> '' and v_rec.owner_user_id = v_uid) or v_role in ('super_admin', 'editor');

  if v_rec.visibility <> 'community' and not v_is_privileged then
    raise exception 'Not authorized to access this private Barsi memorial';
  end if;

  if p_action = 'reset-cycle' then
    if not v_is_privileged then
      raise exception 'Only the memorial owner or moderator can start a new Khatm cycle';
    end if;
    update public.barsi_records
       set khatm_paras = '{}'::jsonb,
           updated_at = now()
     where id = p_barsi_id
     returning * into v_rec;
    return v_rec;
  end if;

  if p_para is null or p_para < 1 or p_para > 30 then
    raise exception 'Para number must be between 1 and 30';
  end if;

  v_key := p_para::text;
  v_existing_reader := v_rec.khatm_paras ->> v_key;
  v_clean_reader := left(coalesce(nullif(trim(p_reader_name), ''), 'Believer'), 80);

  if p_action = 'unclaim' then
    if v_existing_reader is null then
      return v_rec;
    end if;
    if not v_is_privileged and lower(v_existing_reader) <> lower(v_clean_reader) then
      raise exception 'Only the memorial owner or the reader who claimed this Para may release it';
    end if;
    update public.barsi_records
       set khatm_paras = khatm_paras - v_key,
           updated_at = now()
     where id = p_barsi_id
     returning * into v_rec;
    return v_rec;
  end if;

  -- Default 'claim': never overwrite an existing claim from another family member
  if v_existing_reader is not null then
    return v_rec;
  end if;

  update public.barsi_records
     set khatm_paras = jsonb_set(coalesce(khatm_paras, '{}'::jsonb), array[v_key], to_jsonb(v_clean_reader), true),
         updated_at = now()
   where id = p_barsi_id
   returning * into v_rec;
  return v_rec;
end;
$$;

-- Atomically log an Isal-e-Sawab gift without exposing direct UPDATE on community rows
create or replace function public.log_barsi_gift_atomic(
  p_barsi_id text,
  p_donor_name text,
  p_gift_type text,
  p_count integer default 1
)
returns public.barsi_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rec public.barsi_records;
  v_uid text := coalesce(auth.uid()::text, '');
  v_role text := coalesce(public.current_user_role(), '');
  v_count integer := greatest(1, least(coalesce(p_count, 1), 10000));
  v_donor text := left(coalesce(nullif(trim(p_donor_name), ''), 'Believer'), 80);
  v_log jsonb;
begin
  select * into v_rec from public.barsi_records where id = p_barsi_id for update;
  if not found then
    raise exception 'Barsi record not found';
  end if;

  if v_rec.visibility <> 'community'
     and not ((v_uid <> '' and v_rec.owner_user_id = v_uid) or v_role in ('super_admin', 'editor')) then
    raise exception 'Not authorized to gift on this private Barsi memorial';
  end if;

  v_log := jsonb_build_object(
    'id', 'gift_' || encode(gen_random_bytes(8), 'hex'),
    'donorName', v_donor,
    'giftType', left(coalesce(p_gift_type, 'Surah Al-Fatihah'), 64),
    'count', v_count,
    'createdAt', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  );

  update public.barsi_records
     set total_durood_count = total_durood_count + case when p_gift_type = 'Durood-e-Pak (100x)' then v_count else 0 end,
         total_yasin_count  = total_yasin_count  + case when p_gift_type = 'Surah Yasin' then v_count else 0 end,
         total_fatiha_count = total_fatiha_count + case when p_gift_type not in ('Durood-e-Pak (100x)', 'Surah Yasin') then v_count else 0 end,
         gift_logs = (select coalesce(jsonb_agg(elem), '[]'::jsonb)
                        from (select elem from jsonb_array_elements(jsonb_build_array(v_log) || coalesce(v_rec.gift_logs, '[]'::jsonb)) elem limit 40) sub),
         updated_at = now()
   where id = p_barsi_id
   returning * into v_rec;
  return v_rec;
end;
$$;

grant execute on function public.update_barsi_para(text, integer, text, text) to anon, authenticated;
grant execute on function public.log_barsi_gift_atomic(text, text, text, integer) to anon, authenticated;

-- ============================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES (HARDENED)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.auliya_records enable row level security;
alter table public.urs_events enable row level security;
alter table public.barsi_records enable row level security;
alter table public.platform_config enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: users read/update own active profile (role, status, xp locked); staff reads directory; super_admin manages roles
create policy "profiles_select_self_or_staff" on public.profiles
  for select using (
    auth.uid() = id
    or public.current_user_role() in ('super_admin', 'editor')
  );

create policy "profiles_update_self_safe" on public.profiles
  for update using (
    auth.uid() = id
    and status = 'active'
  )
  with check (
    auth.uid() = id
    and status = 'active'
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and status = (select p.status from public.profiles p where p.id = auth.uid())
    and xp = (select p.xp from public.profiles p where p.id = auth.uid())
  );

create policy "profiles_super_admin_manage" on public.profiles
  for update using (public.current_user_role() = 'super_admin');

-- Auliya: public reads Published; staff reads all; creators can ONLY submit Draft / Scholarly Verification for themselves; ONLY editor/super_admin can Publish
create policy "auliya_select_published_or_staff" on public.auliya_records
  for select using (
    status = 'Published'
    or public.current_user_role() in ('super_admin', 'editor', 'creator')
  );

create policy "auliya_insert_contributors" on public.auliya_records
  for insert with check (
    public.current_user_role() in ('super_admin', 'editor')
    or (
      public.current_user_role() = 'creator'
      and created_by_user_id = auth.uid()::text
      and status in ('Draft', 'Scholarly Verification')
    )
  );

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

create policy "auliya_delete_admin" on public.auliya_records
  for delete using (public.current_user_role() = 'super_admin');

-- Urs Events: same strict editorial gate
create policy "urs_select_published_or_staff" on public.urs_events
  for select using (
    status = 'Published'
    or public.current_user_role() in ('super_admin', 'editor', 'creator')
  );

create policy "urs_insert_contributors" on public.urs_events
  for insert with check (
    public.current_user_role() in ('super_admin', 'editor')
    or (
      public.current_user_role() = 'creator'
      and created_by_user_id = auth.uid()::text
      and status in ('Draft', 'Scholarly Verification')
    )
  );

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

create policy "urs_delete_admin" on public.urs_events
  for delete using (public.current_user_role() = 'super_admin');

-- Barsi Records: public reads community; owners/moderators ONLY may directly UPDATE/DELETE.
-- Community Fatiha gifts and 30-Para claims MUST go through SECURITY DEFINER RPCs above.
create policy "barsi_select_community_or_owner" on public.barsi_records
  for select using (
    visibility = 'community'
    or owner_user_id = auth.uid()::text
    or public.current_user_role() in ('super_admin', 'editor')
  );

create policy "barsi_insert_authenticated" on public.barsi_records
  for insert with check (
    auth.uid() is not null
    and owner_user_id = auth.uid()::text
  );

create policy "barsi_update_owner_or_moderator" on public.barsi_records
  for update using (
    owner_user_id = auth.uid()::text
    or public.current_user_role() in ('super_admin', 'editor')
  )
  with check (
    owner_user_id = auth.uid()::text
    or public.current_user_role() in ('super_admin', 'editor')
  );

create policy "barsi_delete_owner_or_admin" on public.barsi_records
  for delete using (
    owner_user_id = auth.uid()::text
    or public.current_user_role() in ('super_admin', 'editor')
  );

-- Platform Config: readable by everyone, writable by editor/super_admin
create policy "config_select_all" on public.platform_config
  for select using (true);

create policy "config_write_staff" on public.platform_config
  for all using (public.current_user_role() in ('super_admin', 'editor'))
  with check (public.current_user_role() in ('super_admin', 'editor'));

-- Audit Logs: readable & appendable ONLY by verified staff with authentic actor_id & actor_role
create policy "audit_select_staff" on public.audit_logs
  for select using (public.current_user_role() in ('super_admin', 'editor', 'creator'));

create policy "audit_insert_staff_verified" on public.audit_logs
  for insert with check (
    auth.uid() is not null
    and public.current_user_role() in ('super_admin', 'editor', 'creator')
    and actor_id = auth.uid()::text
    and actor_role = public.current_user_role()
  );
