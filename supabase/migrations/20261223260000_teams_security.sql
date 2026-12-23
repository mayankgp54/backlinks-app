-- Teams, shared rate limits, and member-visible activity.
-- Does not drop or reset existing tables.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teams_name_len check (char_length(name) between 2 and 80)
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (team_id, user_id),
  constraint team_members_role check (role in ('owner', 'admin', 'editor', 'viewer'))
);

create table if not exists public.team_invites (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  email text not null,
  role text not null default 'viewer',
  invited_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint team_invites_role check (role in ('admin', 'editor', 'viewer')),
  constraint team_invites_email_len check (char_length(email) between 5 and 160)
);

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null
);

create index if not exists team_members_user_id_idx on public.team_members (user_id);
create index if not exists team_invites_email_idx on public.team_invites (email);

drop trigger if exists teams_set_updated_at on public.teams;
create trigger teams_set_updated_at
before update on public.teams
for each row execute function public.set_updated_at();

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_invites enable row level security;
alter table public.rate_limits enable row level security;

create or replace function public.is_team_member(p_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members
    where team_id = p_team_id and user_id = auth.uid()
  ) or public.is_admin();
$$;

create or replace function public.team_role(p_team_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.team_members
  where team_id = p_team_id and user_id = auth.uid();
$$;

revoke all on function public.is_team_member(uuid) from public;
revoke all on function public.team_role(uuid) from public;
grant execute on function public.is_team_member(uuid) to authenticated;
grant execute on function public.team_role(uuid) to authenticated;

drop policy if exists teams_select_member on public.teams;
create policy teams_select_member
on public.teams for select to authenticated
using (public.is_team_member(id) or owner_id = auth.uid());

drop policy if exists teams_insert_own on public.teams;
create policy teams_insert_own
on public.teams for insert to authenticated
with check (owner_id = auth.uid() and public.is_active_user());

drop policy if exists teams_update_admin on public.teams;
create policy teams_update_admin
on public.teams for update to authenticated
using (owner_id = auth.uid() or public.team_role(id) in ('owner', 'admin'))
with check (owner_id = auth.uid() or public.team_role(id) in ('owner', 'admin'));

drop policy if exists team_members_select on public.team_members;
create policy team_members_select
on public.team_members for select to authenticated
using (public.is_team_member(team_id) or user_id = auth.uid());

drop policy if exists team_members_write on public.team_members;
create policy team_members_write
on public.team_members for all to authenticated
using (
  public.team_role(team_id) in ('owner', 'admin')
  or public.is_admin()
)
with check (
  public.team_role(team_id) in ('owner', 'admin')
  or user_id = auth.uid()
  or public.is_admin()
);

drop policy if exists team_invites_select on public.team_invites;
create policy team_invites_select
on public.team_invites for select to authenticated
using (
  public.is_team_member(team_id)
  or email = (select email from public.profiles where id = auth.uid())
);

drop policy if exists team_invites_write on public.team_invites;
create policy team_invites_write
on public.team_invites for all to authenticated
using (public.team_role(team_id) in ('owner', 'admin') or public.is_admin())
with check (public.team_role(team_id) in ('owner', 'admin') or public.is_admin());

drop policy if exists team_invites_accept on public.team_invites;
create policy team_invites_accept
on public.team_invites for update to authenticated
using (email = (select email from public.profiles where id = auth.uid()))
with check (email = (select email from public.profiles where id = auth.uid()));

drop policy if exists audit_logs_select_own on public.audit_logs;
create policy audit_logs_select_own
on public.audit_logs for select to authenticated
using (actor_id = auth.uid() or public.is_admin());

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_ms integer
)
returns table (allowed boolean, remaining integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_row public.rate_limits%rowtype;
  window_interval interval := make_interval(secs => greatest(p_window_ms, 1000) / 1000.0);
begin
  select * into current_row from public.rate_limits where key = p_key for update;

  if not found or current_row.reset_at <= now() then
    insert into public.rate_limits (key, count, reset_at)
    values (p_key, 1, now() + window_interval)
    on conflict (key) do update
      set count = 1, reset_at = now() + window_interval;
    allowed := true;
    remaining := greatest(p_limit - 1, 0);
    return next;
    return;
  end if;

  if current_row.count >= p_limit then
    allowed := false;
    remaining := 0;
    return next;
    return;
  end if;

  update public.rate_limits
    set count = count + 1
    where key = p_key;

  allowed := true;
  remaining := greatest(p_limit - current_row.count - 1, 0);
  return next;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public;
grant execute on function public.check_rate_limit(text, integer, integer) to authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to anon;
