-- Allow SQL editor / postgres sessions to approve listings before the admin UI exists.
-- Does not drop or reset existing tables.

create or replace function public.protect_website_review_fields()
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
    if not privileged then
      new.status := 'unverified';
      new.verified_at := null;
      new.rejection_reason := null;
      new.metrics_source := 'self_reported';
    end if;
    return new;
  end if;

  if not privileged and new.owner_id is distinct from old.owner_id then
    raise exception 'You cannot change website ownership';
  end if;

  if not privileged
     and new.status in ('approved', 'rejected')
     and new.status is distinct from old.status then
    raise exception 'Only an editor can approve or reject a website';
  end if;

  if not privileged
     and (
       new.verified_at is distinct from old.verified_at
       or new.verification_token is distinct from old.verification_token
     ) then
    raise exception 'Verification fields can only be changed by the server';
  end if;

  if not privileged
     and (
       new.domain is distinct from old.domain
       or new.url is distinct from old.url
     ) then
    new.status := 'unverified';
    new.verified_at := null;
    new.verification_method := null;
    new.rejection_reason := null;
  end if;

  if new.status = 'pending' and new.verified_at is null then
    raise exception 'A website must be verified before it can be pending';
  end if;

  if new.status = 'approved' and new.verified_at is null then
    raise exception 'A website must be verified before it can be approved';
  end if;

  return new;
end;
$$;
