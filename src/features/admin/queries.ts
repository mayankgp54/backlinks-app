import "server-only";

import { requireAdmin } from "@/lib/auth/dal";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { sanitizeSearch } from "@/features/admin/params";
import type {
  AdminAnnouncement,
  AdminArticle,
  AdminAuditLog,
  AdminCategory,
  AdminDispute,
  AdminEmailTemplate,
  AdminFlag,
  AdminLink,
  AdminListFilters,
  AdminProfile,
  AdminReport,
  AdminRequest,
  AdminRequestEvent,
  AdminSiteSetting,
  AdminStaff,
  AdminStats,
  AdminWebsite,
} from "@/features/admin/types";

const PAGE_SIZE = 20;

function firstRelation<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function pageRange(page: number) {
  const from = (page - 1) * PAGE_SIZE;
  return { from, to: from + PAGE_SIZE - 1 };
}

function pageResult<T>(rows: T[], count: number | null) {
  const total = count ?? 0;
  return {
    rows,
    total,
    pageSize: PAGE_SIZE,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

async function countRows(
  table: string,
  filters?: { column: string; value: string | boolean },
) {
  const supabase = await createClient();
  let query = supabase.from(table).select("id", { count: "exact", head: true });
  if (filters) {
    query = query.eq(filters.column, filters.value);
  }
  const { count, error } = await query;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

const websiteSelect =
  "id, owner_id, category_id, url, domain, name, niche, language, country, description, monthly_traffic, domain_rating, metrics_source, verification_method, verified_at, status, rejection_reason, created_at, owner:profiles!websites_owner_id_fkey(email, display_name), categories(name, slug)";

function mapWebsite(
  row: Omit<AdminWebsite, "owner" | "categories"> & {
    owner: AdminWebsite["owner"] | AdminWebsite["owner"][];
    categories: AdminWebsite["categories"] | AdminWebsite["categories"][];
  },
): AdminWebsite {
  return {
    ...row,
    owner: firstRelation(row.owner),
    categories: firstRelation(row.categories),
  };
}

export async function getAdminStats(): Promise<AdminStats> {
  await requireAdmin();
  const supabase = await createClient();

  const [
    users,
    activeUsers,
    websites,
    pendingWebsites,
    approvedWebsites,
    requests,
    liveLinks,
    lostLinks,
    openReports,
    disputedRequests,
    openFlags,
    pendingArticles,
  ] = await Promise.all([
    countRows("profiles"),
    countRows("profiles", { column: "status", value: "active" }),
    countRows("websites"),
    countRows("websites", { column: "status", value: "pending" }),
    countRows("websites", { column: "status", value: "approved" }),
    countRows("exchange_requests"),
    supabase
      .from("links")
      .select("id", { count: "exact", head: true })
      .eq("is_live", true)
      .then(({ count, error }) => {
        if (error) throw new Error(error.message);
        return count ?? 0;
      }),
    supabase
      .from("links")
      .select("id", { count: "exact", head: true })
      .eq("is_live", false)
      .then(({ count, error }) => {
        if (error) throw new Error(error.message);
        return count ?? 0;
      }),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .in("status", ["open", "under_review"])
      .then(({ count, error }) => {
        if (error) throw new Error(error.message);
        return count ?? 0;
      }),
    countRows("exchange_requests", { column: "status", value: "disputed" }),
    supabase
      .from("trust_flags")
      .select("id", { count: "exact", head: true })
      .in("status", ["open", "under_review"])
      .then(({ count, error }) => {
        if (error) throw new Error(error.message);
        return count ?? 0;
      }),
    countRows("articles", { column: "status", value: "in_review" }),
  ]);

  const { count: openRequests, error: openError } = await supabase
    .from("exchange_requests")
    .select("id", { count: "exact", head: true })
    .in("status", ["pending", "accepted", "published", "verified", "disputed"]);
  if (openError) throw new Error(openError.message);

  return {
    users,
    activeUsers,
    websites,
    pendingWebsites,
    approvedWebsites,
    requests,
    openRequests: openRequests ?? 0,
    liveLinks,
    lostLinks,
    openReports,
    disputedRequests,
    openFlags,
    pendingArticles,
  };
}

export async function getAdminDashboardCharts() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: requests, error: requestError }, { data: websites, error: websiteError }, { data: links, error: linkError }] =
    await Promise.all([
      supabase.from("exchange_requests").select("status"),
      supabase.from("websites").select("status"),
      supabase.from("links").select("is_live"),
    ]);
  if (requestError) throw new Error(requestError.message);
  if (websiteError) throw new Error(websiteError.message);
  if (linkError) throw new Error(linkError.message);

  const requestCounts = new Map<string, number>();
  for (const row of requests ?? []) {
    requestCounts.set(row.status, (requestCounts.get(row.status) ?? 0) + 1);
  }
  const websiteCounts = new Map<string, number>();
  for (const row of websites ?? []) {
    websiteCounts.set(row.status, (websiteCounts.get(row.status) ?? 0) + 1);
  }

  return {
    requestStatus: [
      "pending",
      "accepted",
      "published",
      "verified",
      "completed",
      "disputed",
      "rejected",
      "cancelled",
    ].map((name) => ({ name, value: requestCounts.get(name) ?? 0 })),
    websiteStatus: ["unverified", "pending", "approved", "rejected"].map(
      (name) => ({ name, value: websiteCounts.get(name) ?? 0 }),
    ),
    linkHealth: [
      { name: "Live", value: (links ?? []).filter((link) => link.is_live).length },
      { name: "Lost", value: (links ?? []).filter((link) => !link.is_live).length },
    ],
  };
}

export async function listAdminStaff(): Promise<AdminStaff[]> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, display_name")
    .eq("role", "admin")
    .eq("status", "active")
    .order("email");
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminStaff[];
}

export async function listAdminUsers(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("profiles")
    .select("id, email, display_name, role, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.or(`email.ilike.%${search}%,display_name.ilike.%${search}%`);
  }
  if (["active", "suspended", "banned"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const result = pageResult((data ?? []) as AdminProfile[], count);
  return { users: result.rows, ...result };
}

export async function getAdminUser(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, display_name, role, status, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const [{ count: websiteCount }, { count: requestCount }] = await Promise.all([
    supabase
      .from("websites")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", id),
    supabase
      .from("exchange_requests")
      .select("id", { count: "exact", head: true })
      .or(`requester_id.eq.${id},recipient_id.eq.${id}`),
  ]);

  const { data: websites, error: websiteError } = await supabase
    .from("websites")
    .select("id, name, domain, status, created_at")
    .eq("owner_id", id)
    .order("created_at", { ascending: false })
    .limit(10);
  if (websiteError) throw new Error(websiteError.message);

  return {
    profile: data as AdminProfile,
    websiteCount: websiteCount ?? 0,
    requestCount: requestCount ?? 0,
    websites: websites ?? [],
  };
}

export async function listPendingWebsites() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("websites")
    .select(websiteSelect)
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<Parameters<typeof mapWebsite>[0]>).map(mapWebsite);
}

export async function listAdminWebsites(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("websites")
    .select(websiteSelect, { count: "exact" })
    .order("created_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.or(`name.ilike.%${search}%,domain.ilike.%${search}%`);
  }
  if (["unverified", "pending", "approved", "rejected"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);
  const result = pageResult(
    ((data ?? []) as Array<Parameters<typeof mapWebsite>[0]>).map(mapWebsite),
    count,
  );
  return { websites: result.rows, ...result };
}

export async function getAdminWebsite(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("websites")
    .select(websiteSelect)
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapWebsite(data as Parameters<typeof mapWebsite>[0]);
}

export async function listWebsiteFlags(websiteId: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trust_flags")
    .select("id, user_id, website_id, kind, reason, status, review_note, created_at")
    .eq("website_id", websiteId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminFlag[];
}

export async function listAdminCategories() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug, description, active, created_at")
    .order("name");

  if (error) throw new Error(error.message);
  return (data ?? []) as AdminCategory[];
}

export async function listAdminRequests(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("exchange_requests")
    .select(
      "id, requester_id, recipient_id, anchor_text, rel_value, status, published_url, message, created_at, updated_at, requester:profiles!exchange_requests_requester_id_fkey(email, display_name), recipient:profiles!exchange_requests_recipient_id_fkey(email, display_name), requester_site:websites!exchange_requests_requester_website_id_fkey(name, domain), target_site:websites!exchange_requests_target_website_id_fkey(name, domain)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.ilike("anchor_text", `%${search}%`);
  }
  if (
    [
      "pending",
      "accepted",
      "rejected",
      "cancelled",
      "published",
      "verified",
      "completed",
      "disputed",
    ].includes(filters.status)
  ) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as Array<
    Omit<AdminRequest, "requester" | "recipient" | "requester_site" | "target_site"> & {
      requester: AdminRequest["requester"] | AdminRequest["requester"][];
      recipient: AdminRequest["recipient"] | AdminRequest["recipient"][];
      requester_site: AdminRequest["requester_site"] | AdminRequest["requester_site"][];
      target_site: AdminRequest["target_site"] | AdminRequest["target_site"][];
    }
  >).map((row) => ({
    ...row,
    requester: firstRelation(row.requester),
    recipient: firstRelation(row.recipient),
    requester_site: firstRelation(row.requester_site),
    target_site: firstRelation(row.target_site),
  }));

  const result = pageResult(rows, count);
  return { requests: result.rows, ...result };
}

export async function getAdminRequest(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const adminRequestSelect =
    "id, requester_id, recipient_id, anchor_text, rel_value, status, published_url, return_page_url, return_anchor_text, return_published_url, message, created_at, updated_at, requester:profiles!exchange_requests_requester_id_fkey(email, display_name), recipient:profiles!exchange_requests_recipient_id_fkey(email, display_name), requester_site:websites!exchange_requests_requester_website_id_fkey(name, domain), target_site:websites!exchange_requests_target_website_id_fkey(name, domain)";
  const adminRequestSelectFallback =
    "id, requester_id, recipient_id, anchor_text, rel_value, status, published_url, message, created_at, updated_at, requester:profiles!exchange_requests_requester_id_fkey(email, display_name), recipient:profiles!exchange_requests_recipient_id_fkey(email, display_name), requester_site:websites!exchange_requests_requester_website_id_fkey(name, domain), target_site:websites!exchange_requests_target_website_id_fkey(name, domain)";
  const primary = await supabase
    .from("exchange_requests")
    .select(adminRequestSelect)
    .eq("id", id)
    .maybeSingle();
  const result =
    primary.error && isMissingColumn(primary.error.message, "return_page_url")
      ? await supabase
          .from("exchange_requests")
          .select(adminRequestSelectFallback)
          .eq("id", id)
          .maybeSingle()
      : primary;
  if (result.error) throw new Error(result.error.message);
  const data = result.data;
  if (!data) return null;

  const row = data as Omit<
    AdminRequest,
    "requester" | "recipient" | "requester_site" | "target_site"
  > & {
    requester: AdminRequest["requester"] | AdminRequest["requester"][];
    recipient: AdminRequest["recipient"] | AdminRequest["recipient"][];
    requester_site: AdminRequest["requester_site"] | AdminRequest["requester_site"][];
    target_site: AdminRequest["target_site"] | AdminRequest["target_site"][];
  };

  const { data: events, error: eventError } = await supabase
    .from("request_status_events")
    .select("id, request_id, from_status, to_status, actor_id, created_at")
    .eq("request_id", id)
    .order("created_at", { ascending: true });
  if (eventError) throw new Error(eventError.message);

  return {
    request: {
      ...row,
      requester: firstRelation(row.requester),
      recipient: firstRelation(row.recipient),
      requester_site: firstRelation(row.requester_site),
      target_site: firstRelation(row.target_site),
    } satisfies AdminRequest,
    events: (events ?? []) as AdminRequestEvent[],
  };
}

export async function listAdminLinks(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("links")
    .select(
      "id, request_id, page_url, target_url, anchor_text, agreed_rel, last_rel, is_live, last_checked_at, created_at, publisher:websites!links_publisher_website_id_fkey(name, domain)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.or(`anchor_text.ilike.%${search}%,page_url.ilike.%${search}%`);
  }
  if (filters.status === "live") query = query.eq("is_live", true);
  if (filters.status === "lost") query = query.eq("is_live", false);

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as Array<
    Omit<AdminLink, "publisher"> & {
      publisher: AdminLink["publisher"] | AdminLink["publisher"][];
    }
  >).map((row) => ({
    ...row,
    publisher: firstRelation(row.publisher),
  }));
  const result = pageResult(rows, count);
  return { links: result.rows, ...result };
}

export async function listAdminReports(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("reports")
    .select(
      "id, reporter_id, reported_user_id, reported_website_id, reason, description, status, assigned_to, admin_notes, resolved_by, resolved_at, created_at, reporter:profiles!reports_reporter_id_fkey(email, display_name), reported_user:profiles!reports_reported_user_id_fkey(email, display_name), reported_website:websites!reports_reported_website_id_fkey(name, domain), assignee:profiles!reports_assigned_to_fkey(email, display_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.ilike("reason", `%${search}%`);
  }
  if (["open", "under_review", "resolved", "dismissed"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as Array<
    Omit<AdminReport, "reporter" | "reported_user" | "reported_website" | "assignee"> & {
      reporter: AdminReport["reporter"] | AdminReport["reporter"][];
      reported_user: AdminReport["reported_user"] | AdminReport["reported_user"][];
      reported_website:
        | AdminReport["reported_website"]
        | AdminReport["reported_website"][];
      assignee: AdminReport["assignee"] | AdminReport["assignee"][];
    }
  >).map((row) => ({
    ...row,
    reporter: firstRelation(row.reporter),
    reported_user: firstRelation(row.reported_user),
    reported_website: firstRelation(row.reported_website),
    assignee: firstRelation(row.assignee),
  }));
  const result = pageResult(rows, count);
  return { reports: result.rows, ...result };
}

export async function listAdminDisputes(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("exchange_requests")
    .select(
      "id, requester_id, recipient_id, anchor_text, rel_value, status, published_url, dispute_reason, dispute_opened_by, dispute_assigned_to, dispute_admin_notes, created_at, updated_at, requester_site:websites!exchange_requests_requester_website_id_fkey(name, domain), target_site:websites!exchange_requests_target_website_id_fkey(name, domain), assignee:profiles!exchange_requests_dispute_assigned_to_fkey(email, display_name)",
      { count: "exact" },
    )
    .eq("status", "disputed")
    .order("updated_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.ilike("anchor_text", `%${search}%`);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as Array<
    Omit<AdminDispute, "requester_site" | "target_site" | "assignee" | "status"> & {
      status: string;
      requester_site: AdminDispute["requester_site"] | AdminDispute["requester_site"][];
      target_site: AdminDispute["target_site"] | AdminDispute["target_site"][];
      assignee: AdminDispute["assignee"] | AdminDispute["assignee"][];
    }
  >).map((row) => ({
    ...row,
    status: "disputed" as const,
    requester_site: firstRelation(row.requester_site),
    target_site: firstRelation(row.target_site),
    assignee: firstRelation(row.assignee),
  }));
  const result = pageResult(rows, count);
  return { disputes: result.rows, ...result };
}

export async function listAdminFlags(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("trust_flags")
    .select(
      "id, user_id, website_id, kind, reason, status, review_note, created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  if (["open", "under_review", "cleared", "upheld"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);
  const result = pageResult((data ?? []) as AdminFlag[], count);
  return { flags: result.rows, ...result };
}

export async function listAdminArticles(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("articles")
    .select(
      "id, request_id, title, body, status, updated_at, created_at, request:exchange_requests!articles_request_id_fkey(anchor_text, requester_id, recipient_id)",
      { count: "exact" },
    )
    .order("updated_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.ilike("title", `%${search}%`);
  }
  if (["draft", "in_review", "approved", "published"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  } else {
    query = query.eq("status", "in_review");
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as Array<
    Omit<AdminArticle, "request"> & {
      request: AdminArticle["request"] | AdminArticle["request"][];
    }
  >).map((row) => ({
    ...row,
    request: firstRelation(row.request),
  }));
  const result = pageResult(rows, count);
  return { articles: result.rows, ...result };
}

export async function getAdminArticle(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .select(
      "id, request_id, title, body, status, updated_at, created_at, request:exchange_requests!articles_request_id_fkey(anchor_text, requester_id, recipient_id)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as Omit<AdminArticle, "request"> & {
    request: AdminArticle["request"] | AdminArticle["request"][];
  };
  return { ...row, request: firstRelation(row.request) };
}

export async function listAuditLogs(filters: AdminListFilters) {
  await requireAdmin();
  const supabase = await createClient();
  const { from, to } = pageRange(filters.page);
  let query = supabase
    .from("audit_logs")
    .select(
      "id, actor_id, action, entity_type, entity_id, metadata, ip_address, created_at, actor:profiles!audit_logs_actor_id_fkey(email, display_name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });

  const search = sanitizeSearch(filters.q);
  if (search) {
    query = query.or(`action.ilike.%${search}%,entity_type.ilike.%${search}%`);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw new Error(error.message);

  const rows = ((data ?? []) as Array<
    Omit<AdminAuditLog, "actor"> & {
      actor: AdminAuditLog["actor"] | AdminAuditLog["actor"][];
    }
  >).map((row) => ({
    ...row,
    actor: firstRelation(row.actor),
  }));
  const result = pageResult(rows, count);
  return { logs: result.rows, ...result };
}

export async function listRecentAuditLogs(limit = 8) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_logs")
    .select(
      "id, actor_id, action, entity_type, entity_id, metadata, ip_address, created_at, actor:profiles!audit_logs_actor_id_fkey(email, display_name)",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<
    Omit<AdminAuditLog, "actor"> & {
      actor: AdminAuditLog["actor"] | AdminAuditLog["actor"][];
    }
  >).map((row) => ({
    ...row,
    actor: firstRelation(row.actor),
  }));
}

export async function listAnnouncements() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, created_by, created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminAnnouncement[];
}

export async function listSiteSettings() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value, updated_at")
    .order("key");
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminSiteSetting[];
}

export async function listEmailTemplates() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_templates")
    .select("id, key, name, subject, body, updated_at")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminEmailTemplate[];
}
