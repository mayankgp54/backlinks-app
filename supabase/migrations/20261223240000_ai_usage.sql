-- Daily AI usage tracking. Does not drop or reset existing tables.

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now(),
  constraint ai_usage_kind check (kind in ('topics', 'outline', 'outreach', 'relevance'))
);

create index if not exists ai_usage_user_day_idx on public.ai_usage (user_id, created_at desc);

alter table public.ai_usage enable row level security;

drop policy if exists ai_usage_select_own on public.ai_usage;
create policy ai_usage_select_own
on public.ai_usage for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists ai_usage_insert_own on public.ai_usage;
create policy ai_usage_insert_own
on public.ai_usage for insert to authenticated
with check (user_id = auth.uid() and public.is_active_user());
