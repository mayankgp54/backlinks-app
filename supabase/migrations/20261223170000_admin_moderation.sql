-- Admin moderation, disputes, reviews, reports, and blocks.
-- Does not drop or reset existing tables.

alter table public.exchange_requests
  add column if not exists dispute_reason text,
  add column if not exists dispute_opened_by uuid references public.profiles (id) on delete set null;

alter table public.exchange_requests
  drop constraint if exists exchange_requests_dispute_reason_len;
alter table public.exchange_requests
  add constraint exchange_requests_dispute_reason_len check (
    dispute_reason is null or char_length(dispute_reason) between 10 and 1000
  );

alter table public.reports
  drop constraint if exists reports_reason_len;
alter table public.reports
  add constraint reports_reason_len check (char_length(reason) between 3 and 120);

alter table public.reports
  drop constraint if exists reports_description_len;
alter table public.reports
  add constraint reports_description_len check (
    description is null or char_length(description) <= 2000
  );

alter table public.reviews
  drop constraint if exists reviews_comment_len;
alter table public.reviews
  add constraint reviews_comment_len check (
    comment is null or char_length(comment) <= 1000
  );

create index if not exists reports_created_at_idx on public.reports (created_at desc);
create index if not exists exchange_requests_disputed_idx
  on public.exchange_requests (updated_at desc)
  where status = 'disputed';

-- SQL editor sessions must be able to promote the first admin.
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin()
     or public.is_service_role()
     or auth.uid() is null then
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

create or replace function public.protect_exchange_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  privileged boolean := public.is_admin()
    or public.is_service_role()
    or auth.uid() is null;
  is_party boolean := auth.uid() in (old.requester_id, old.recipient_id);
begin
  if tg_op = 'INSERT' then
    if not privileged and new.status is distinct from 'pending' then
      new.status := 'pending';
    end if;
    new.published_url := null;
    new.dispute_reason := null;
    new.dispute_opened_by := null;
    return new;
  end if;

  if not privileged
     and (
       new.requester_id is distinct from old.requester_id
       or new.recipient_id is distinct from old.recipient_id
       or new.requester_website_id is distinct from old.requester_website_id
       or new.target_website_id is distinct from old.target_website_id
       or new.target_page_url is distinct from old.target_page_url
       or new.anchor_text is distinct from old.anchor_text
       or new.message is distinct from old.message
       or new.rel_value is distinct from old.rel_value
     ) then
    raise exception 'The placement agreement cannot be changed after it is sent';
  end if;

  if not privileged
     and new.published_url is distinct from old.published_url
     and not (
       auth.uid() = old.recipient_id
       and old.status in ('accepted', 'published', 'verified')
     ) then
    raise exception 'Only the publisher can set the published page';
  end if;

  if not privileged
     and (
       new.dispute_reason is distinct from old.dispute_reason
       or new.dispute_opened_by is distinct from old.dispute_opened_by
     )
     and not (
       is_party
       and old.status in ('accepted', 'published', 'verified')
       and new.status = 'disputed'
     ) then
    raise exception 'Only a party can open a dispute on this request';
  end if;

  if new.status is distinct from old.status and not privileged then
    if old.status = 'pending'
       and new.status = 'accepted'
       and auth.uid() = old.recipient_id then
      return new;
    end if;

    if old.status = 'pending'
       and new.status = 'rejected'
       and auth.uid() = old.recipient_id then
      return new;
    end if;

    if old.status in ('pending', 'accepted')
       and new.status = 'cancelled'
       and auth.uid() = old.requester_id then
      return new;
    end if;

    if old.status = 'accepted'
       and new.status in ('published', 'verified')
       and auth.uid() = old.recipient_id then
      return new;
    end if;

    if old.status in ('published', 'verified')
       and new.status in ('published', 'verified')
       and is_party then
      return new;
    end if;

    if old.status = 'verified'
       and new.status = 'completed'
       and is_party then
      return new;
    end if;

    if old.status in ('accepted', 'published', 'verified')
       and new.status = 'disputed'
       and is_party then
      return new;
    end if;

    raise exception 'That request status change is not allowed';
  end if;

  return new;
end;
$$;

create or replace function public.protect_request_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  request_status public.request_status;
  requester uuid;
  recipient uuid;
begin
  select status, requester_id, recipient_id
  into request_status, requester, recipient
  from public.exchange_requests
  where id = new.request_id;

  if request_status is null then
    raise exception 'Request not found';
  end if;

  if request_status not in ('pending', 'accepted', 'published', 'verified', 'disputed') then
    raise exception 'This request is closed';
  end if;

  if new.sender_id is distinct from requester
     and new.sender_id is distinct from recipient then
    raise exception 'Only the two parties can send messages';
  end if;

  return new;
end;
$$;

create or replace function public.protect_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  request_status public.request_status;
  requester uuid;
  recipient uuid;
begin
  select status, requester_id, recipient_id
  into request_status, requester, recipient
  from public.exchange_requests
  where id = new.request_id;

  if request_status is distinct from 'completed' then
    raise exception 'Reviews are available after a request is completed';
  end if;

  if new.reviewer_id is distinct from requester
     and new.reviewer_id is distinct from recipient then
    raise exception 'Only the two parties can leave a review';
  end if;

  if new.reviewer_id = requester and new.reviewee_id is distinct from recipient then
    raise exception 'Review the other party on this request';
  end if;

  if new.reviewer_id = recipient and new.reviewee_id is distinct from requester then
    raise exception 'Review the other party on this request';
  end if;

  return new;
end;
$$;

drop trigger if exists reviews_protect_insert on public.reviews;
create trigger reviews_protect_insert
before insert on public.reviews
for each row execute function public.protect_review();

create or replace function public.protect_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.reported_user_id is not distinct from new.reporter_id then
    raise exception 'You cannot report yourself';
  end if;

  if new.reported_website_id is not null then
    if exists (
      select 1
      from public.websites
      where id = new.reported_website_id
        and owner_id = new.reporter_id
    ) then
      raise exception 'You cannot report your own website';
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'open';
    new.resolved_by := null;
    new.resolved_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists reports_protect_write on public.reports;
create trigger reports_protect_write
before insert or update on public.reports
for each row execute function public.protect_report();

drop policy if exists profiles_select_blocked on public.profiles;
create policy profiles_select_blocked
on public.profiles for select to authenticated
using (
  exists (
    select 1
    from public.user_blocks
    where blocker_id = auth.uid()
      and blocked_id = profiles.id
  )
);

drop policy if exists user_blocks_select_own on public.user_blocks;
create policy user_blocks_select_own
on public.user_blocks for select to authenticated
using (
  blocker_id = auth.uid()
  or blocked_id = auth.uid()
  or public.is_admin()
);

drop policy if exists reviews_insert_own on public.reviews;
create policy reviews_insert_own
on public.reviews for insert to authenticated
with check (reviewer_id = auth.uid() and public.is_active_user());
