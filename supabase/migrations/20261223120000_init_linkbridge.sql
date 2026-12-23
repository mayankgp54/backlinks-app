-- LinkBridge initial schema
-- Apply in the Supabase SQL editor or with the Supabase CLI.
-- Do not drop existing tables. This migration creates new objects only.

create extension if not exists "pgcrypto";

-- ─── Enums ──────────────────────────────────────────────────────────────────

do $$ begin
  create type public.user_role as enum ('user', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.profile_status as enum ('active', 'suspended', 'banned');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.website_status as enum ('unverified', 'pending', 'approved', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.verification_method as enum ('meta', 'dns');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.request_status as enum (
    'pending',
    'accepted',
    'rejected',
    'cancelled',
    'published',
    'verified',
    'completed',
    'disputed'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.link_rel as enum ('sponsored', 'nofollow');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.report_status as enum ('open', 'under_review', 'resolved', 'dismissed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.metrics_source as enum ('self_reported', 'api');
exception when duplicate_object then null;
end $$;

-- ─── Helpers ────────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ─── Tables ─────────────────────────────────────────────────────────────────

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text,
  avatar_url text,
  bio text,
  role public.user_role not null default 'user',
  status public.profile_status not null default 'active',
  email_notifications boolean not null default true,
  monthly_request_limit integer not null default 20
    check (monthly_request_limit >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_len check (
    display_name is null or char_length(display_name) between 2 and 80
  )
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and status = 'active'
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and status = 'active'
  );
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table if not exists public.websites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  url text not null,
  domain text not null,
  name text not null,
  niche text,
  language text not null,
  country text not null,
  description text,
  monthly_traffic integer check (monthly_traffic is null or monthly_traffic >= 0),
  domain_rating integer check (
    domain_rating is null or (domain_rating >= 0 and domain_rating <= 100)
  ),
  metrics_source public.metrics_source not null default 'self_reported',
  verification_method public.verification_method,
  verification_token text not null default encode(gen_random_bytes(16), 'hex'),
  verified_at timestamptz,
  status public.website_status not null default 'unverified',
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint websites_domain_unique unique (domain),
  constraint websites_url_format check (url ~* '^https?://'),
  constraint websites_name_len check (char_length(name) between 2 and 120)
);

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  requester_website_id uuid not null references public.websites (id) on delete cascade,
  target_website_id uuid not null references public.websites (id) on delete cascade,
  target_page_url text not null,
  anchor_text text not null,
  message text,
  rel_value public.link_rel not null,
  status public.request_status not null default 'pending',
  published_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exchange_requests_distinct_parties check (requester_id <> recipient_id),
  constraint exchange_requests_distinct_sites check (requester_website_id <> target_website_id),
  constraint exchange_requests_anchor_len check (char_length(anchor_text) between 1 and 120)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.exchange_requests (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_body_len check (char_length(body) between 1 and 4000)
);

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.exchange_requests (id) on delete cascade,
  publisher_website_id uuid not null references public.websites (id) on delete cascade,
  page_url text not null,
  target_url text not null,
  anchor_text text not null,
  agreed_rel public.link_rel not null,
  last_rel text,
  is_live boolean not null default false,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.link_checks (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.links (id) on delete cascade,
  checked_at timestamptz not null default now(),
  http_status integer,
  found boolean not null default false,
  rel_value text,
  error text
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.exchange_requests (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_reviewer unique (request_id, reviewer_id),
  constraint reviews_distinct_people check (reviewer_id <> reviewee_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid references public.profiles (id) on delete set null,
  reported_website_id uuid references public.websites (id) on delete set null,
  reason text not null,
  description text,
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_target_present check (
    reported_user_id is not null or reported_website_id is not null
  )
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_id)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

-- ─── Indexes ────────────────────────────────────────────────────────────────

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_status_idx on public.profiles (status);
create index if not exists websites_owner_id_idx on public.websites (owner_id);
create index if not exists websites_status_idx on public.websites (status);
create index if not exists websites_category_id_idx on public.websites (category_id);
create index if not exists websites_language_idx on public.websites (language);
create index if not exists websites_country_idx on public.websites (country);
create index if not exists exchange_requests_requester_id_idx on public.exchange_requests (requester_id);
create index if not exists exchange_requests_recipient_id_idx on public.exchange_requests (recipient_id);
create index if not exists exchange_requests_status_idx on public.exchange_requests (status);
create index if not exists exchange_requests_created_at_idx on public.exchange_requests (created_at desc);
create index if not exists messages_request_id_idx on public.messages (request_id, created_at);
create index if not exists messages_sender_id_idx on public.messages (sender_id);
create index if not exists links_publisher_website_id_idx on public.links (publisher_website_id);
create index if not exists link_checks_link_id_idx on public.link_checks (link_id, checked_at desc);
create index if not exists reviews_reviewee_id_idx on public.reviews (reviewee_id);
create index if not exists notifications_user_id_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;
create index if not exists reports_status_idx on public.reports (status);
create index if not exists reports_reporter_id_idx on public.reports (reporter_id);
create index if not exists audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_actor_id_idx on public.audit_logs (actor_id);

-- ─── Updated-at triggers ────────────────────────────────────────────────────

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists websites_set_updated_at on public.websites;
create trigger websites_set_updated_at
before update on public.websites
for each row execute function public.set_updated_at();

drop trigger if exists exchange_requests_set_updated_at on public.exchange_requests;
create trigger exchange_requests_set_updated_at
before update on public.exchange_requests
for each row execute function public.set_updated_at();

drop trigger if exists links_set_updated_at on public.links;
create trigger links_set_updated_at
before update on public.links
for each row execute function public.set_updated_at();

drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
before update on public.reports
for each row execute function public.set_updated_at();

-- ─── Profile bootstrap ──────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ─── Reference categories ───────────────────────────────────────────────────

insert into public.categories (name, slug, description)
values
  ('Business', 'business', 'Company, operations, and B2B websites'),
  ('Ecommerce', 'ecommerce', 'Online stores and product catalogues'),
  ('Education', 'education', 'Courses, schools, and learning resources'),
  ('Finance', 'finance', 'Personal finance, investing, and accounting'),
  ('Health', 'health', 'Health, fitness, and medical information'),
  ('Lifestyle', 'lifestyle', 'Home, food, fashion, and personal life'),
  ('Marketing', 'marketing', 'SEO, content, and growth websites'),
  ('SaaS', 'saas', 'Software products and developer tools'),
  ('Technology', 'technology', 'Software, hardware, and technical publications'),
  ('Travel', 'travel', 'Destinations, hotels, and trip planning')
on conflict (slug) do nothing;

-- ─── Row Level Security ─────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.websites enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.messages enable row level security;
alter table public.links enable row level security;
alter table public.link_checks enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.user_blocks enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles
drop policy if exists profiles_select_own_or_admin on public.profiles;
create policy profiles_select_own_or_admin
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles for update to authenticated
using (id = auth.uid() and status = 'active')
with check (id = auth.uid());

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.email is distinct from old.email
     or new.monthly_request_limit is distinct from old.monthly_request_limit then
    raise exception 'You cannot change protected profile fields';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_privileges on public.profiles;
create trigger profiles_protect_privileges
before update on public.profiles
for each row execute function public.protect_profile_privileges();

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update
on public.profiles for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Categories
drop policy if exists categories_select_all on public.categories;
create policy categories_select_all
on public.categories for select to anon, authenticated
using (true);

drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write
on public.categories for all to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Websites
drop policy if exists websites_select_approved on public.websites;
create policy websites_select_approved
on public.websites for select to anon, authenticated
using (status = 'approved');

drop policy if exists websites_select_own_or_admin on public.websites;
create policy websites_select_own_or_admin
on public.websites for select to authenticated
using (owner_id = auth.uid() or public.is_admin());

drop policy if exists websites_insert_own on public.websites;
create policy websites_insert_own
on public.websites for insert to authenticated
with check (owner_id = auth.uid() and public.is_active_user());

drop policy if exists websites_update_own on public.websites;
create policy websites_update_own
on public.websites for update to authenticated
using (owner_id = auth.uid() and public.is_active_user())
with check (owner_id = auth.uid());

drop policy if exists websites_admin_update on public.websites;
create policy websites_admin_update
on public.websites for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists websites_delete_own on public.websites;
create policy websites_delete_own
on public.websites for delete to authenticated
using (owner_id = auth.uid() or public.is_admin());

-- Exchange requests
drop policy if exists exchange_requests_select_party on public.exchange_requests;
create policy exchange_requests_select_party
on public.exchange_requests for select to authenticated
using (
  requester_id = auth.uid()
  or recipient_id = auth.uid()
  or public.is_admin()
);

drop policy if exists exchange_requests_insert_own on public.exchange_requests;
create policy exchange_requests_insert_own
on public.exchange_requests for insert to authenticated
with check (requester_id = auth.uid() and public.is_active_user());

drop policy if exists exchange_requests_update_party on public.exchange_requests;
create policy exchange_requests_update_party
on public.exchange_requests for update to authenticated
using (
  requester_id = auth.uid()
  or recipient_id = auth.uid()
  or public.is_admin()
)
with check (
  requester_id = auth.uid()
  or recipient_id = auth.uid()
  or public.is_admin()
);

-- Messages: only the two parties on the request
drop policy if exists messages_select_party on public.messages;
create policy messages_select_party
on public.messages for select to authenticated
using (
  exists (
    select 1
    from public.exchange_requests r
    where r.id = messages.request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists messages_insert_party on public.messages;
create policy messages_insert_party
on public.messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1
    from public.exchange_requests r
    where r.id = messages.request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid())
  )
);

-- Links
drop policy if exists links_select_party on public.links;
create policy links_select_party
on public.links for select to authenticated
using (
  exists (
    select 1
    from public.exchange_requests r
    where r.id = links.request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists links_insert_party on public.links;
create policy links_insert_party
on public.links for insert to authenticated
with check (
  exists (
    select 1
    from public.exchange_requests r
    where r.id = links.request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid())
  )
);

drop policy if exists links_update_party on public.links;
create policy links_update_party
on public.links for update to authenticated
using (
  exists (
    select 1
    from public.exchange_requests r
    where r.id = links.request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid() or public.is_admin())
  )
);

-- Link checks
drop policy if exists link_checks_select_party on public.link_checks;
create policy link_checks_select_party
on public.link_checks for select to authenticated
using (
  exists (
    select 1
    from public.links l
    join public.exchange_requests r on r.id = l.request_id
    where l.id = link_checks.link_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid() or public.is_admin())
  )
);

-- Reviews
drop policy if exists reviews_select_authenticated on public.reviews;
create policy reviews_select_authenticated
on public.reviews for select to authenticated
using (true);

drop policy if exists reviews_insert_own on public.reviews;
create policy reviews_insert_own
on public.reviews for insert to authenticated
with check (reviewer_id = auth.uid() and public.is_active_user());

-- Notifications
drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
on public.notifications for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own
on public.notifications for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Reports
drop policy if exists reports_select_own_or_admin on public.reports;
create policy reports_select_own_or_admin
on public.reports for select to authenticated
using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own
on public.reports for insert to authenticated
with check (reporter_id = auth.uid() and public.is_active_user());

drop policy if exists reports_admin_update on public.reports;
create policy reports_admin_update
on public.reports for update to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Blocks
drop policy if exists user_blocks_select_own on public.user_blocks;
create policy user_blocks_select_own
on public.user_blocks for select to authenticated
using (blocker_id = auth.uid() or public.is_admin());

drop policy if exists user_blocks_insert_own on public.user_blocks;
create policy user_blocks_insert_own
on public.user_blocks for insert to authenticated
with check (blocker_id = auth.uid() and public.is_active_user());

drop policy if exists user_blocks_delete_own on public.user_blocks;
create policy user_blocks_delete_own
on public.user_blocks for delete to authenticated
using (blocker_id = auth.uid());

-- Audit logs: admins only
drop policy if exists audit_logs_admin_select on public.audit_logs;
create policy audit_logs_admin_select
on public.audit_logs for select to authenticated
using (public.is_admin());

drop policy if exists audit_logs_admin_insert on public.audit_logs;
create policy audit_logs_admin_insert
on public.audit_logs for insert to authenticated
with check (public.is_admin() or actor_id = auth.uid());

-- Realtime for request chat
alter table public.messages replica identity full;
alter table public.notifications replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
end $$;
