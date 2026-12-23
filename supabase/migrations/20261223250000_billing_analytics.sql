-- Plans, subscriptions, invoices, payment events, and paid placements.
-- Does not drop or reset existing tables.

alter table public.exchange_requests
  add column if not exists is_paid boolean not null default false;

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  amount_paise integer not null default 0 check (amount_paise >= 0),
  currency text not null default 'INR',
  monthly_request_limit integer not null default 20 check (monthly_request_limit >= 0),
  website_limit integer not null default 5 check (website_limit >= 0),
  razorpay_plan_id text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  status text not null default 'inactive',
  razorpay_subscription_id text,
  razorpay_order_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_status check (status in ('inactive', 'active', 'past_due', 'cancelled'))
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  status text not null default 'issued',
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  constraint invoices_status check (status in ('issued', 'paid', 'failed'))
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  event_id text unique,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists subscriptions_user_id_idx on public.subscriptions (user_id, created_at desc);
create index if not exists invoices_user_id_idx on public.invoices (user_id, created_at desc);

drop trigger if exists plans_set_updated_at on public.plans;
create trigger plans_set_updated_at
before update on public.plans
for each row execute function public.set_updated_at();

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.invoices enable row level security;
alter table public.payment_events enable row level security;

drop policy if exists plans_select_active on public.plans;
create policy plans_select_active
on public.plans for select to authenticated
using (active or public.is_admin());

drop policy if exists plans_admin_write on public.plans;
create policy plans_admin_write
on public.plans for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own
on public.subscriptions for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists invoices_select_own on public.invoices;
create policy invoices_select_own
on public.invoices for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists payment_events_admin_select on public.payment_events;
create policy payment_events_admin_select
on public.payment_events for select to authenticated
using (public.is_admin());

insert into public.plans (slug, name, description, amount_paise, monthly_request_limit, website_limit)
values
  ('free', 'Free', 'Default member limits.', 0, 20, 5),
  ('pro', 'Pro', 'Higher monthly request and website limits.', 99900, 60, 15),
  ('business', 'Business', 'Team-scale listing and request limits.', 249900, 150, 40)
on conflict (slug) do nothing;
