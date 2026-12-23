-- Keep exchange agreements stable and limit who can change a request status.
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
       or new.published_url is distinct from old.published_url
     ) then
    raise exception 'The placement agreement cannot be changed after it is sent';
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

    raise exception 'That request status change is not allowed';
  end if;

  return new;
end;
$$;

drop trigger if exists exchange_requests_protect on public.exchange_requests;
create trigger exchange_requests_protect
before insert or update on public.exchange_requests
for each row execute function public.protect_exchange_request();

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

  if request_status not in ('pending', 'accepted') then
    raise exception 'This request is closed';
  end if;

  if new.sender_id is distinct from requester
     and new.sender_id is distinct from recipient then
    raise exception 'Only the two parties can send messages';
  end if;

  return new;
end;
$$;

drop trigger if exists messages_protect_request on public.messages;
create trigger messages_protect_request
before insert on public.messages
for each row execute function public.protect_request_message();
