-- Articles, revisions, comments, and collaboration deadlines.
-- Does not drop or reset existing tables.

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.exchange_requests (id) on delete cascade,
  title text not null default '',
  body text not null default '',
  status text not null default 'draft',
  updated_by uuid references public.profiles (id) on delete set null,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint articles_status check (status in ('draft', 'in_review', 'approved', 'published')),
  constraint articles_title_len check (char_length(title) <= 180)
);

create table if not exists public.article_revisions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  editor_id uuid references public.profiles (id) on delete set null,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.article_comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint article_comments_body_len check (char_length(body) between 1 and 2000)
);

create table if not exists public.collaboration_deadlines (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.exchange_requests (id) on delete cascade,
  due_at timestamptz not null,
  reminder_sent_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists article_revisions_article_id_idx on public.article_revisions (article_id, created_at desc);
create index if not exists article_comments_article_id_idx on public.article_comments (article_id, created_at);
create index if not exists collaboration_deadlines_due_at_idx on public.collaboration_deadlines (due_at);

drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at
before update on public.articles
for each row execute function public.set_updated_at();

drop trigger if exists collaboration_deadlines_set_updated_at on public.collaboration_deadlines;
create trigger collaboration_deadlines_set_updated_at
before update on public.collaboration_deadlines
for each row execute function public.set_updated_at();

alter table public.articles enable row level security;
alter table public.article_revisions enable row level security;
alter table public.article_comments enable row level security;
alter table public.collaboration_deadlines enable row level security;

create or replace function public.is_request_party(p_request_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.exchange_requests r
    where r.id = p_request_id
      and (r.requester_id = auth.uid() or r.recipient_id = auth.uid() or public.is_admin())
  );
$$;

revoke all on function public.is_request_party(uuid) from public;
grant execute on function public.is_request_party(uuid) to authenticated;

drop policy if exists articles_party on public.articles;
create policy articles_party
on public.articles for all to authenticated
using (public.is_request_party(request_id))
with check (public.is_request_party(request_id) and public.is_active_user());

drop policy if exists article_revisions_party on public.article_revisions;
create policy article_revisions_party
on public.article_revisions for select to authenticated
using (
  exists (
    select 1 from public.articles a
    where a.id = article_id and public.is_request_party(a.request_id)
  )
);

drop policy if exists article_revisions_insert on public.article_revisions;
create policy article_revisions_insert
on public.article_revisions for insert to authenticated
with check (
  public.is_active_user()
  and exists (
    select 1 from public.articles a
    where a.id = article_id and public.is_request_party(a.request_id)
  )
);

drop policy if exists article_comments_party on public.article_comments;
create policy article_comments_party
on public.article_comments for select to authenticated
using (
  exists (
    select 1 from public.articles a
    where a.id = article_id and public.is_request_party(a.request_id)
  )
);

drop policy if exists article_comments_insert on public.article_comments;
create policy article_comments_insert
on public.article_comments for insert to authenticated
with check (
  author_id = auth.uid()
  and public.is_active_user()
  and exists (
    select 1 from public.articles a
    where a.id = article_id and public.is_request_party(a.request_id)
  )
);

drop policy if exists collaboration_deadlines_party on public.collaboration_deadlines;
create policy collaboration_deadlines_party
on public.collaboration_deadlines for all to authenticated
using (public.is_request_party(request_id))
with check (public.is_request_party(request_id) and public.is_active_user());
