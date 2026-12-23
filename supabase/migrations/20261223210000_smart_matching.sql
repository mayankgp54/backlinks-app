-- Saved searches, favorites, and match alerts.
-- Does not drop or reset existing tables.

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  filters jsonb not null default '{}'::jsonb,
  alerts_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saved_searches_name_len check (char_length(name) between 2 and 80)
);

create table if not exists public.favorite_websites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  website_id uuid not null references public.websites (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, website_id)
);

create table if not exists public.match_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  saved_search_id uuid references public.saved_searches (id) on delete set null,
  website_id uuid not null references public.websites (id) on delete cascade,
  score integer not null check (score between 0 and 100),
  reasons text[] not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists saved_searches_user_id_idx on public.saved_searches (user_id, created_at desc);
create index if not exists favorite_websites_user_id_idx on public.favorite_websites (user_id);
create index if not exists match_alerts_user_id_idx on public.match_alerts (user_id, created_at desc);

drop trigger if exists saved_searches_set_updated_at on public.saved_searches;
create trigger saved_searches_set_updated_at
before update on public.saved_searches
for each row execute function public.set_updated_at();

alter table public.saved_searches enable row level security;
alter table public.favorite_websites enable row level security;
alter table public.match_alerts enable row level security;

drop policy if exists saved_searches_own on public.saved_searches;
create policy saved_searches_own
on public.saved_searches for all to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() and public.is_active_user());

drop policy if exists favorite_websites_own on public.favorite_websites;
create policy favorite_websites_own
on public.favorite_websites for all to authenticated
using (user_id = auth.uid() or public.is_admin())
with check (user_id = auth.uid() and public.is_active_user());

drop policy if exists match_alerts_select_own on public.match_alerts;
create policy match_alerts_select_own
on public.match_alerts for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists match_alerts_update_own on public.match_alerts;
create policy match_alerts_update_own
on public.match_alerts for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());
