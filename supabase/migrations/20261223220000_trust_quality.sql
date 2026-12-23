-- Trust scores, quality flags, and appeals.
-- Does not drop or reset existing tables.

create table if not exists public.trust_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  website_id uuid references public.websites (id) on delete cascade,
  kind text not null,
  reason text not null,
  status text not null default 'open',
  created_by uuid references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint trust_flags_kind check (kind in ('spam', 'link_farm', 'quality', 'other')),
  constraint trust_flags_status check (status in ('open', 'under_review', 'cleared', 'upheld')),
  constraint trust_flags_reason_len check (char_length(reason) between 5 and 500),
  constraint trust_flags_target check (user_id is not null or website_id is not null)
);

create table if not exists public.appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  website_id uuid references public.websites (id) on delete set null,
  kind text not null,
  message text not null,
  status text not null default 'open',
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appeals_kind check (kind in ('account_suspension', 'website_rejection', 'quality_flag')),
  constraint appeals_status check (status in ('open', 'under_review', 'accepted', 'rejected')),
  constraint appeals_message_len check (char_length(message) between 10 and 2000)
);

create index if not exists trust_flags_status_idx on public.trust_flags (status, created_at desc);
create index if not exists trust_flags_user_id_idx on public.trust_flags (user_id);
create index if not exists appeals_user_id_idx on public.appeals (user_id, created_at desc);
create index if not exists appeals_status_idx on public.appeals (status, created_at desc);

drop trigger if exists trust_flags_set_updated_at on public.trust_flags;
create trigger trust_flags_set_updated_at
before update on public.trust_flags
for each row execute function public.set_updated_at();

drop trigger if exists appeals_set_updated_at on public.appeals;
create trigger appeals_set_updated_at
before update on public.appeals
for each row execute function public.set_updated_at();

alter table public.trust_flags enable row level security;
alter table public.appeals enable row level security;

drop policy if exists trust_flags_select on public.trust_flags;
create policy trust_flags_select
on public.trust_flags for select to authenticated
using (public.is_admin() or user_id = auth.uid());

drop policy if exists trust_flags_admin_write on public.trust_flags;
create policy trust_flags_admin_write
on public.trust_flags for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists appeals_select on public.appeals;
create policy appeals_select
on public.appeals for select to authenticated
using (user_id = auth.uid() or public.is_admin());

drop policy if exists appeals_insert_own on public.appeals;
create policy appeals_insert_own
on public.appeals for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists appeals_admin_update on public.appeals;
create policy appeals_admin_update
on public.appeals for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create or replace function public.trust_snapshots(p_ids uuid[])
returns table (
  user_id uuid,
  verified_websites integer,
  approved_websites integer,
  completed_requests integer,
  closed_requests integer,
  review_avg numeric,
  review_count integer,
  avg_response_hours numeric,
  open_reports integer,
  upheld_reports integer,
  open_flags integer,
  account_status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    (
      select count(*)::integer
      from public.websites w
      where w.owner_id = p.id and w.verified_at is not null
    ) as verified_websites,
    (
      select count(*)::integer
      from public.websites w
      where w.owner_id = p.id and w.status = 'approved'
    ) as approved_websites,
    (
      select count(*)::integer
      from public.exchange_requests r
      where (r.requester_id = p.id or r.recipient_id = p.id)
        and r.status = 'completed'
    ) as completed_requests,
    (
      select count(*)::integer
      from public.exchange_requests r
      where (r.requester_id = p.id or r.recipient_id = p.id)
        and r.status in ('completed', 'disputed', 'rejected', 'cancelled')
    ) as closed_requests,
    (
      select avg(rv.rating)::numeric
      from public.reviews rv
      where rv.reviewee_id = p.id
    ) as review_avg,
    (
      select count(*)::integer
      from public.reviews rv
      where rv.reviewee_id = p.id
    ) as review_count,
    (
      select avg(extract(epoch from (m.created_at - r.created_at)) / 3600.0)::numeric
      from public.exchange_requests r
      join public.messages m on m.request_id = r.id and m.sender_id = p.id
      where r.recipient_id = p.id
        and m.created_at = (
          select min(m2.created_at)
          from public.messages m2
          where m2.request_id = r.id and m2.sender_id = p.id
        )
    ) as avg_response_hours,
    (
      select count(*)::integer
      from public.reports rp
      where rp.reported_user_id = p.id
        and rp.status in ('open', 'under_review')
    ) as open_reports,
    (
      select count(*)::integer
      from public.reports rp
      where rp.reported_user_id = p.id
        and rp.status = 'resolved'
    ) as upheld_reports,
    (
      select count(*)::integer
      from public.trust_flags tf
      where tf.user_id = p.id
        and tf.status in ('open', 'under_review', 'upheld')
    ) as open_flags,
    p.status::text as account_status
  from public.profiles p
  where p.id = any (p_ids);
$$;

revoke all on function public.trust_snapshots(uuid[]) from public;
grant execute on function public.trust_snapshots(uuid[]) to authenticated;
