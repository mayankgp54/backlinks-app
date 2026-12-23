-- Admin panel fields, settings, announcements, and request history.
-- Additive only. Does not drop or reset existing tables or data.

alter table public.categories
  add column if not exists active boolean not null default true;

alter table public.reports
  add column if not exists assigned_to uuid references public.profiles (id) on delete set null,
  add column if not exists admin_notes text;

alter table public.reports
  drop constraint if exists reports_admin_notes_len;
alter table public.reports
  add constraint reports_admin_notes_len check (
    admin_notes is null or char_length(admin_notes) <= 2000
  );

alter table public.exchange_requests
  add column if not exists dispute_assigned_to uuid references public.profiles (id) on delete set null,
  add column if not exists dispute_admin_notes text;

alter table public.exchange_requests
  drop constraint if exists exchange_requests_dispute_admin_notes_len;
alter table public.exchange_requests
  add constraint exchange_requests_dispute_admin_notes_len check (
    dispute_admin_notes is null or char_length(dispute_admin_notes) <= 2000
  );

create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint site_settings_key_format check (key ~ '^[a-z0-9_]+$'),
  constraint site_settings_value_len check (char_length(value) <= 2000)
);

create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  subject text not null,
  body text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint email_templates_key_format check (key ~ '^[a-z0-9_]+$'),
  constraint email_templates_name_len check (char_length(name) between 2 and 80),
  constraint email_templates_subject_len check (char_length(subject) between 2 and 180),
  constraint email_templates_body_len check (char_length(body) between 2 and 4000)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint announcements_title_len check (char_length(title) between 3 and 120),
  constraint announcements_body_len check (char_length(body) between 3 and 2000)
);

create table if not exists public.request_status_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.exchange_requests (id) on delete cascade,
  from_status public.request_status,
  to_status public.request_status not null,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists categories_active_idx on public.categories (active, name);
create index if not exists reports_assigned_to_idx on public.reports (assigned_to);
create index if not exists announcements_created_at_idx on public.announcements (created_at desc);
create index if not exists request_status_events_request_id_idx
  on public.request_status_events (request_id, created_at desc);

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

drop trigger if exists email_templates_set_updated_at on public.email_templates;
create trigger email_templates_set_updated_at
before update on public.email_templates
for each row execute function public.set_updated_at();

create or replace function public.record_request_status_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.request_status_events (request_id, from_status, to_status, actor_id)
    values (new.id, null, new.status, auth.uid());
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.request_status_events (request_id, from_status, to_status, actor_id)
    values (new.id, old.status, new.status, auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists exchange_requests_status_events on public.exchange_requests;
create trigger exchange_requests_status_events
after insert or update of status on public.exchange_requests
for each row execute function public.record_request_status_event();

insert into public.request_status_events (request_id, from_status, to_status, actor_id, created_at)
select r.id, null, r.status, null, r.created_at
from public.exchange_requests r
where not exists (
  select 1 from public.request_status_events e where e.request_id = r.id
);

insert into public.site_settings (key, value)
values
  ('site_name', 'LinkBridge'),
  ('support_email', ''),
  ('maintenance_notice', '')
on conflict (key) do nothing;

insert into public.email_templates (key, name, subject, body)
values
  (
    'website_approved',
    'Website approved',
    'Your website was approved',
    'Your listing is now visible in the marketplace.'
  ),
  (
    'website_rejected',
    'Website rejected',
    'Your website needs changes',
    'Your listing was rejected. Review the reason and submit again after updating it.'
  ),
  (
    'account_status',
    'Account status',
    'Your account status changed',
    'An editor updated your account status.'
  ),
  (
    'announcement',
    'Announcement',
    'LinkBridge announcement',
    'There is a new announcement from the LinkBridge team.'
  )
on conflict (key) do nothing;

alter table public.site_settings enable row level security;
alter table public.email_templates enable row level security;
alter table public.announcements enable row level security;
alter table public.request_status_events enable row level security;

drop policy if exists site_settings_admin_all on public.site_settings;
create policy site_settings_admin_all
on public.site_settings for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists email_templates_admin_all on public.email_templates;
create policy email_templates_admin_all
on public.email_templates for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists announcements_admin_all on public.announcements;
create policy announcements_admin_all
on public.announcements for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists request_status_events_select on public.request_status_events;
create policy request_status_events_select
on public.request_status_events for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.exchange_requests r
    where r.id = request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid())
  )
);

revoke all on function public.record_request_status_event() from public;
grant execute on function public.record_request_status_event() to authenticated;
