-- Allow published-link checks and party notifications.
-- Does not drop or reset existing tables.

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

  if request_status not in ('pending', 'accepted', 'published', 'verified') then
    raise exception 'This request is closed';
  end if;

  if new.sender_id is distinct from requester
     and new.sender_id is distinct from recipient then
    raise exception 'Only the two parties can send messages';
  end if;

  return new;
end;
$$;

drop policy if exists link_checks_insert_party on public.link_checks;
create policy link_checks_insert_party
on public.link_checks for insert to authenticated
with check (
  exists (
    select 1
    from public.links l
    join public.exchange_requests r on r.id = l.request_id
    where l.id = link_checks.link_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid())
  )
);

create or replace function public.protect_notification_update()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id
     or new.type is distinct from old.type
     or new.title is distinct from old.title
     or new.body is distinct from old.body
     or new.data is distinct from old.data
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the read state of a notification can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists notifications_protect_update on public.notifications;
create trigger notifications_protect_update
before update on public.notifications
for each row execute function public.protect_notification_update();
