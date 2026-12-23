-- Partner display names for request parties, plus message read receipts.
-- Does not drop or reset existing tables.

create or replace function public.party_profiles(p_ids uuid[])
returns table (
  id uuid,
  display_name text,
  avatar_url text,
  bio text
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.display_name, p.avatar_url, p.bio
  from public.profiles p
  where p.id = any (p_ids)
    and (
      p.id = auth.uid()
      or public.is_admin()
      or exists (
        select 1
        from public.exchange_requests r
        where (
          (r.requester_id = auth.uid() and r.recipient_id = p.id)
          or (r.recipient_id = auth.uid() and r.requester_id = p.id)
        )
      )
    );
$$;

revoke all on function public.party_profiles(uuid[]) from public;
grant execute on function public.party_profiles(uuid[]) to authenticated;

create or replace function public.protect_message_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id is distinct from old.id
     or new.request_id is distinct from old.request_id
     or new.sender_id is distinct from old.sender_id
     or new.body is distinct from old.body
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the read status of a message can be updated';
  end if;

  if auth.uid() is not null and auth.uid() = old.sender_id then
    raise exception 'You cannot mark your own message as read';
  end if;

  if old.read_at is not null then
    new.read_at := old.read_at;
  elsif new.read_at is null then
    new.read_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists messages_protect_update on public.messages;
create trigger messages_protect_update
before update on public.messages
for each row execute function public.protect_message_update();

drop policy if exists messages_update_read on public.messages;
create policy messages_update_read
on public.messages for update to authenticated
using (
  sender_id <> auth.uid()
  and exists (
    select 1
    from public.exchange_requests r
    where r.id = messages.request_id
      and (
        r.requester_id = auth.uid()
        or r.recipient_id = auth.uid()
        or public.is_admin()
      )
  )
)
with check (
  sender_id <> auth.uid()
  and exists (
    select 1
    from public.exchange_requests r
    where r.id = messages.request_id
      and (
        r.requester_id = auth.uid()
        or r.recipient_id = auth.uid()
        or public.is_admin()
      )
  )
);
