-- Clear LinkBridge member data before going live.
-- Keeps schema, categories, site settings, and email templates.
-- Run in the Supabase SQL editor. This cannot be undone.
-- Do not delete storage.objects here. Supabase blocks that SQL.
-- Empty the website-images bucket in Storage after this script.
-- The static admin is recreated when the app starts or /login is opened.

begin;

truncate table
  public.push_subscriptions,
  public.link_checks,
  public.links,
  public.messages,
  public.reviews,
  public.notifications,
  public.reports,
  public.user_blocks,
  public.audit_logs,
  public.article_comments,
  public.article_revisions,
  public.articles,
  public.collaboration_deadlines,
  public.trust_flags,
  public.appeals,
  public.saved_searches,
  public.favorite_websites,
  public.match_alerts,
  public.user_preferences,
  public.ai_usage,
  public.payment_events,
  public.invoices,
  public.subscriptions,
  public.team_invites,
  public.team_members,
  public.teams,
  public.rate_limits,
  public.request_status_events,
  public.announcements,
  public.exchange_requests,
  public.websites,
  public.profiles
restart identity cascade;

delete from auth.users;

commit;
