-- Reciprocal exchange links, website images, and request return fields.
-- Additive only. Does not drop or reset existing tables or data.

alter table public.websites
  add column if not exists image_url text;

alter table public.websites
  drop constraint if exists websites_image_url_len;
alter table public.websites
  add constraint websites_image_url_len check (
    image_url is null or char_length(image_url) <= 500
  );

alter table public.exchange_requests
  add column if not exists return_page_url text,
  add column if not exists return_anchor_text text,
  add column if not exists return_published_url text;

alter table public.exchange_requests
  drop constraint if exists exchange_requests_return_anchor_len;
alter table public.exchange_requests
  add constraint exchange_requests_return_anchor_len check (
    return_anchor_text is null
    or char_length(return_anchor_text) between 1 and 120
  );

alter table public.links
  add column if not exists direction text not null default 'outbound';

alter table public.links
  drop constraint if exists links_direction_check;
alter table public.links
  add constraint links_direction_check check (direction in ('outbound', 'return'));

alter table public.links
  drop constraint if exists links_request_id_key;

create unique index if not exists links_request_publisher_uidx
  on public.links (request_id, publisher_website_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'website-images',
  'website-images',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists website_images_public_read on storage.objects;
create policy website_images_public_read
on storage.objects for select
using (bucket_id = 'website-images');

drop policy if exists website_images_owner_insert on storage.objects;
create policy website_images_owner_insert
on storage.objects for insert to authenticated
with check (
  bucket_id = 'website-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists website_images_owner_update on storage.objects;
create policy website_images_owner_update
on storage.objects for update to authenticated
using (
  bucket_id = 'website-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'website-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists website_images_owner_delete on storage.objects;
create policy website_images_owner_delete
on storage.objects for delete to authenticated
using (
  bucket_id = 'website-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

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
    new.return_published_url := null;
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
       or new.return_page_url is distinct from old.return_page_url
       or new.return_anchor_text is distinct from old.return_anchor_text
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
     and new.return_published_url is distinct from old.return_published_url
     and not (
       auth.uid() = old.requester_id
       and old.status in ('accepted', 'published', 'verified')
     ) then
    raise exception 'Only the requester can set the return published page';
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
       and is_party then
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

drop policy if exists links_insert_party on public.links;
create policy links_insert_party
on public.links for insert to authenticated
with check (
  exists (
    select 1
    from public.websites w
    where w.id = links.publisher_website_id
      and w.owner_id = auth.uid()
  )
  and exists (
    select 1
    from public.exchange_requests r
    where r.id = links.request_id
      and r.status in ('accepted', 'published', 'verified')
      and (
        (
          r.recipient_id = auth.uid()
          and r.target_website_id = links.publisher_website_id
        )
        or (
          r.requester_id = auth.uid()
          and r.requester_website_id = links.publisher_website_id
        )
      )
  )
);

drop policy if exists links_update_party on public.links;
create policy links_update_party
on public.links for update to authenticated
using (
  exists (
    select 1
    from public.exchange_requests r
    where r.id = links.request_id
      and (
        r.requester_id = auth.uid()
        or r.recipient_id = auth.uid()
        or public.is_admin()
      )
  )
)
with check (
  public.is_admin()
  or (
    exists (
      select 1
      from public.websites w
      where w.id = links.publisher_website_id
        and w.owner_id = auth.uid()
    )
    and exists (
      select 1
      from public.exchange_requests r
      where r.id = links.request_id
        and r.status in ('accepted', 'published', 'verified', 'completed')
        and (
          (
            r.recipient_id = auth.uid()
            and r.target_website_id = links.publisher_website_id
          )
          or (
            r.requester_id = auth.uid()
            and r.requester_website_id = links.publisher_website_id
          )
        )
    )
  )
);
