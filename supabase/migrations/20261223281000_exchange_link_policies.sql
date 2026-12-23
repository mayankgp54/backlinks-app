-- Each party may publish only on their own website for an accepted exchange.
-- Additive only. Safe to run after 20261223280000_exchange_images_email.sql.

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
