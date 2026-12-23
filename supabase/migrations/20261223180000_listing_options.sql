-- Advanced listing and placement options.
-- Does not drop or reset existing tables.

alter table public.websites
  add column if not exists accepts_guest_posts boolean not null default true,
  add column if not exists accepts_link_inserts boolean not null default true,
  add column if not exists preferred_rel text not null default 'either',
  add column if not exists publisher_guidelines text;

alter table public.websites
  drop constraint if exists websites_preferred_rel_check;
alter table public.websites
  add constraint websites_preferred_rel_check
  check (preferred_rel in ('sponsored', 'nofollow', 'either'));

alter table public.websites
  drop constraint if exists websites_guidelines_len;
alter table public.websites
  add constraint websites_guidelines_len
  check (
    publisher_guidelines is null
    or char_length(publisher_guidelines) <= 1000
  );

alter table public.websites
  drop constraint if exists websites_accepts_placement;
alter table public.websites
  add constraint websites_accepts_placement
  check (accepts_guest_posts or accepts_link_inserts);

do $$ begin
  create type public.placement_type as enum ('guest_post', 'link_insert');
exception when duplicate_object then null;
end $$;

alter table public.exchange_requests
  add column if not exists placement_type public.placement_type not null default 'guest_post';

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
       or new.placement_type is distinct from old.placement_type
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
