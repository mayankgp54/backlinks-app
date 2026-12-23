"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/features/admin/audit";
import {
  announcementSchema,
  articleReviewSchema,
  categoryActiveSchema,
  categoryDeleteSchema,
  categorySchema,
  disputeAdminSchema,
  disputeResolveSchema,
  emailTemplateSchema,
  reportAdminSchema,
  reportStatusSchema,
  requestCancelSchema,
  siteSettingsSchema,
  userRoleSchema,
  userStatusSchema,
  websiteReviewSchema,
} from "@/features/admin/validators";
import { notifySavedSearchMatches } from "@/features/matching/notify";
import { notifyUser } from "@/features/notifications/notify";
import { isStaticAdminEmail } from "@/config/static-admin";
import { requireAdmin } from "@/lib/auth/dal";
import { slugify } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AdminActionResult = {
  error?: string;
  success?: string;
};

function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/websites");
  revalidatePath("/admin/approvals");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/requests");
  revalidatePath("/admin/links");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/flags");
  revalidatePath("/admin/disputes");
  revalidatePath("/admin/content");
  revalidatePath("/admin/notifications");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/audit");
  revalidatePath("/marketplace");
  revalidatePath("/notifications");
}

export async function updateUserStatusAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = userStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid account status." };
  }

  const { user } = await requireAdmin();
  if (parsed.data.userId === user.id) {
    return { error: "You cannot change your own account status." };
  }

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, status, role")
    .eq("id", parsed.data.userId)
    .maybeSingle();

  if (error || !profile) {
    return { error: "User not found." };
  }

  if (isStaticAdminEmail(profile.email)) {
    return { error: "The static admin account stays active." };
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ status: parsed.data.status })
    .eq("id", profile.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "user.status_updated",
    entityType: "profile",
    entityId: profile.id,
    metadata: { from: profile.status, to: parsed.data.status },
  });

  await notifyUser({
    userId: profile.id,
    type: "account_status",
    title: "Account status updated",
    body: `Your account is now ${parsed.data.status}.`,
  });

  revalidateAdmin();
  return { success: "Account status updated." };
}

export async function updateUserRoleAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = userRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid role." };
  }

  const { user } = await requireAdmin();
  if (parsed.data.userId === user.id) {
    return { error: "You cannot change your own role." };
  }

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, role")
    .eq("id", parsed.data.userId)
    .maybeSingle();

  if (error || !profile) {
    return { error: "User not found." };
  }

  if (isStaticAdminEmail(profile.email)) {
    return { error: "The static admin account stays an admin." };
  }

  if (profile.role === "admin" && parsed.data.role === "user") {
    const { count } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin")
      .eq("status", "active");
    if ((count ?? 0) <= 1) {
      return { error: "Keep at least one active admin." };
    }
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", profile.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "user.role_updated",
    entityType: "profile",
    entityId: profile.id,
    metadata: { from: profile.role, to: parsed.data.role },
  });

  revalidateAdmin();
  return { success: "Role updated." };
}

export async function reviewWebsiteAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = websiteReviewSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid review decision." };
  }

  if (
    parsed.data.decision === "rejected" &&
    (!parsed.data.rejectionReason || parsed.data.rejectionReason.length < 5)
  ) {
    return { error: "Enter a rejection reason of at least 5 characters." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: website, error } = await supabase
    .from("websites")
    .select(
      "id, owner_id, status, verified_at, name, domain, niche, description, category_id, language, country, monthly_traffic, domain_rating, metrics_source",
    )
    .eq("id", parsed.data.websiteId)
    .maybeSingle();

  if (error || !website) {
    return { error: "Website not found." };
  }
  const canReviewPending = website.status === "pending";
  const canRejectApproved =
    parsed.data.decision === "rejected" && website.status === "approved";
  if (!canReviewPending && !canRejectApproved) {
    return { error: "Only pending websites can be reviewed." };
  }
  if (parsed.data.decision === "approved" && !website.verified_at) {
    return { error: "A website must be verified before it can be approved." };
  }

  const { error: updateError } = await supabase
    .from("websites")
    .update({
      status: parsed.data.decision,
      rejection_reason:
        parsed.data.decision === "rejected"
          ? parsed.data.rejectionReason
          : null,
    })
    .eq("id", website.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action:
      parsed.data.decision === "approved"
        ? "website.approved"
        : "website.rejected",
    entityType: "website",
    entityId: website.id,
    metadata: {
      domain: website.domain,
      reason: parsed.data.rejectionReason || null,
    },
  });

  await notifyUser({
    userId: website.owner_id,
    type:
      parsed.data.decision === "approved"
        ? "website_approved"
        : "website_rejected",
    title:
      parsed.data.decision === "approved"
        ? "Website approved"
        : "Website rejected",
    body:
      parsed.data.decision === "approved"
        ? `${website.name} is now listed in the marketplace.`
        : `${website.name} was rejected. ${parsed.data.rejectionReason}`,
  });

  if (parsed.data.decision === "approved") {
    await notifySavedSearchMatches({
      id: website.id,
      owner_id: website.owner_id,
      name: website.name,
      domain: website.domain,
      niche: website.niche,
      description: website.description,
      category_id: website.category_id,
      language: website.language,
      country: website.country,
      monthly_traffic: website.monthly_traffic,
      domain_rating: website.domain_rating,
      metrics_source: website.metrics_source,
      verified_at: website.verified_at,
    });
  }

  revalidateAdmin();
  revalidatePath("/websites");
  revalidatePath(`/websites/${website.id}`);
  revalidatePath(`/admin/approvals/${website.id}`);
  revalidatePath(`/admin/websites/${website.id}`);
  return {
    success:
      parsed.data.decision === "approved"
        ? "Website approved."
        : "Website rejected.",
  };
}

export async function saveCategoryAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = categorySchema.safeParse({
    ...(typeof input === "object" && input ? input : {}),
    slug:
      typeof input === "object" &&
      input &&
      "slug" in input &&
      typeof input.slug === "string" &&
      input.slug.trim()
        ? input.slug
        : typeof input === "object" &&
            input &&
            "name" in input &&
            typeof input.name === "string"
          ? slugify(input.name)
          : "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the category." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description || null,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("categories")
      .update(payload)
      .eq("id", parsed.data.id);
    if (error) {
      if (error.code === "23505") {
        return { error: "That category name or slug is already used." };
      }
      return { error: error.message };
    }
    await writeAuditLog({
      action: "category.updated",
      entityType: "category",
      entityId: parsed.data.id,
      metadata: { name: payload.name, slug: payload.slug },
    });
  } else {
    const { data, error } = await supabase
      .from("categories")
      .insert(payload)
      .select("id")
      .single();
    if (error || !data) {
      if (error?.code === "23505") {
        return { error: "That category name or slug is already used." };
      }
      return { error: error?.message ?? "The category could not be saved." };
    }
    await writeAuditLog({
      action: "category.created",
      entityType: "category",
      entityId: data.id,
      metadata: { name: payload.name, slug: payload.slug },
    });
  }

  revalidateAdmin();
  return { success: "Category saved." };
}

export async function deleteCategoryAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = categoryDeleteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a category to delete." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: category, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (error || !category) {
    return { error: "Category not found." };
  }

  const { error: deleteError } = await supabase
    .from("categories")
    .delete()
    .eq("id", category.id);

  if (deleteError) {
    return { error: deleteError.message };
  }

  await writeAuditLog({
    action: "category.deleted",
    entityType: "category",
    entityId: category.id,
    metadata: { name: category.name },
  });

  revalidateAdmin();
  return { success: "Category deleted." };
}

export async function setCategoryActiveAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = categoryActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a category to update." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: category, error } = await supabase
    .from("categories")
    .select("id, name, active")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (error || !category) {
    return { error: "Category not found." };
  }

  const { error: updateError } = await supabase
    .from("categories")
    .update({ active: parsed.data.active })
    .eq("id", category.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: parsed.data.active ? "category.enabled" : "category.disabled",
    entityType: "category",
    entityId: category.id,
    metadata: { name: category.name, active: parsed.data.active },
  });

  revalidateAdmin();
  return {
    success: parsed.data.active ? "Category enabled." : "Category disabled.",
  };
}

export async function updateReportStatusAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = reportStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid report status." };
  }

  const { user } = await requireAdmin();
  const supabase = await createClient();
  const { data: report, error } = await supabase
    .from("reports")
    .select("id, status")
    .eq("id", parsed.data.reportId)
    .maybeSingle();

  if (error || !report) {
    return { error: "Report not found." };
  }

  const resolved = ["resolved", "dismissed"].includes(parsed.data.status);
  const { error: updateError } = await supabase
    .from("reports")
    .update({
      status: parsed.data.status,
      resolved_by: resolved ? user.id : null,
      resolved_at: resolved ? new Date().toISOString() : null,
    })
    .eq("id", report.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "report.status_updated",
    entityType: "report",
    entityId: report.id,
    metadata: { from: report.status, to: parsed.data.status },
  });

  revalidateAdmin();
  return { success: "Report updated." };
}

export async function updateReportAdminAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = reportAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Check the report assignment and notes." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: report, error } = await supabase
    .from("reports")
    .select("id")
    .eq("id", parsed.data.reportId)
    .maybeSingle();

  if (error || !report) {
    return { error: "Report not found." };
  }

  const assignedTo = parsed.data.assignedTo || null;
  if (assignedTo) {
    const { data: assignee } = await supabase
      .from("profiles")
      .select("id, role, status")
      .eq("id", assignedTo)
      .maybeSingle();
    if (!assignee || assignee.role !== "admin" || assignee.status !== "active") {
      return { error: "Assign the report to an active admin." };
    }
  }

  const { error: updateError } = await supabase
    .from("reports")
    .update({
      assigned_to: assignedTo,
      admin_notes: parsed.data.adminNotes || null,
    })
    .eq("id", report.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "report.assigned",
    entityType: "report",
    entityId: report.id,
    metadata: { assignedTo },
  });

  revalidateAdmin();
  return { success: "Report notes saved." };
}

export async function resolveDisputeAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = disputeResolveSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid dispute decision." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("exchange_requests")
    .select(
      "id, requester_id, recipient_id, status, published_url, return_page_url, return_published_url, requester_website_id, target_website_id",
    )
    .eq("id", parsed.data.requestId)
    .maybeSingle();

  if (error || !request) {
    return { error: "Request not found." };
  }
  if (request.status !== "disputed") {
    return { error: "This request is not disputed." };
  }

  let nextStatus: "completed" | "cancelled" | "verified" | "published" | "accepted" =
    "cancelled";
  if (parsed.data.decision === "completed") {
    nextStatus = "completed";
  } else if (parsed.data.decision === "cancelled") {
    nextStatus = "cancelled";
  } else if (request.published_url || request.return_published_url) {
    const { data: links } = await supabase
      .from("links")
      .select("is_live, publisher_website_id")
      .eq("request_id", request.id);
    const outboundLive = (links ?? []).some(
      (link) =>
        link.publisher_website_id === request.target_website_id && link.is_live,
    );
    const returnLive =
      !request.return_page_url ||
      (links ?? []).some(
        (link) =>
          link.publisher_website_id === request.requester_website_id &&
          link.is_live,
      );
    nextStatus = outboundLive && returnLive ? "verified" : "published";
  } else {
    nextStatus = "accepted";
  }

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update({ status: nextStatus })
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "dispute.resolved",
    entityType: "exchange_request",
    entityId: request.id,
    metadata: { decision: parsed.data.decision, status: nextStatus },
  });

  await Promise.all([
    notifyUser({
      userId: request.requester_id,
      type: "dispute_resolved",
      title: "Dispute resolved",
      body: `An editor resolved the dispute. The request is now ${nextStatus}.`,
      data: { requestId: request.id },
    }),
    notifyUser({
      userId: request.recipient_id,
      type: "dispute_resolved",
      title: "Dispute resolved",
      body: `An editor resolved the dispute. The request is now ${nextStatus}.`,
      data: { requestId: request.id },
    }),
  ]);

  revalidateAdmin();
  revalidatePath("/requests");
  revalidatePath(`/requests/${request.id}`);
  return { success: "Dispute resolved." };
}

export async function updateDisputeAdminAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = disputeAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Check the dispute assignment and notes." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("exchange_requests")
    .select("id, status")
    .eq("id", parsed.data.requestId)
    .maybeSingle();

  if (error || !request) {
    return { error: "Request not found." };
  }
  if (request.status !== "disputed") {
    return { error: "This request is not disputed." };
  }

  const assignedTo = parsed.data.assignedTo || null;
  if (assignedTo) {
    const { data: assignee } = await supabase
      .from("profiles")
      .select("id, role, status")
      .eq("id", assignedTo)
      .maybeSingle();
    if (!assignee || assignee.role !== "admin" || assignee.status !== "active") {
      return { error: "Assign the dispute to an active admin." };
    }
  }

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update({
      dispute_assigned_to: assignedTo,
      dispute_admin_notes: parsed.data.adminNotes || null,
    })
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "dispute.assigned",
    entityType: "exchange_request",
    entityId: request.id,
    metadata: { assignedTo },
  });

  revalidateAdmin();
  return { success: "Dispute notes saved." };
}

export async function cancelRequestAdminAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = requestCancelSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a cancel reason." };
  }

  await requireAdmin();
  const supabase = await createClient();
  const { data: request, error } = await supabase
    .from("exchange_requests")
    .select("id, requester_id, recipient_id, status")
    .eq("id", parsed.data.requestId)
    .maybeSingle();

  if (error || !request) {
    return { error: "Request not found." };
  }
  if (!["pending", "accepted", "published", "verified", "disputed"].includes(request.status)) {
    return { error: "This request cannot be cancelled." };
  }

  const { error: updateError } = await supabase
    .from("exchange_requests")
    .update({ status: "cancelled" })
    .eq("id", request.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "request.cancelled",
    entityType: "exchange_request",
    entityId: request.id,
    metadata: { from: request.status, reason: parsed.data.reason },
  });

  await Promise.all([
    notifyUser({
      userId: request.requester_id,
      type: "request_cancelled",
      title: "Request cancelled",
      body: `An editor cancelled this request. ${parsed.data.reason}`,
      data: { requestId: request.id },
    }),
    notifyUser({
      userId: request.recipient_id,
      type: "request_cancelled",
      title: "Request cancelled",
      body: `An editor cancelled this request. ${parsed.data.reason}`,
      data: { requestId: request.id },
    }),
  ]);

  revalidateAdmin();
  revalidatePath("/requests");
  revalidatePath(`/requests/${request.id}`);
  revalidatePath(`/admin/requests/${request.id}`);
  return { success: "Request cancelled." };
}

export async function reviewArticleAdminAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = articleReviewSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a valid article decision." };
  }

  const { user } = await requireAdmin();
  const supabase = await createClient();
  const { data: article, error } = await supabase
    .from("articles")
    .select("id, request_id, title, status")
    .eq("id", parsed.data.articleId)
    .maybeSingle();

  if (error || !article) {
    return { error: "Article not found." };
  }
  if (article.status !== "in_review") {
    return { error: "Only articles in review can be decided." };
  }

  const { data: request } = await supabase
    .from("exchange_requests")
    .select("id, requester_id")
    .eq("id", article.request_id)
    .maybeSingle();

  const { error: updateError } = await supabase
    .from("articles")
    .update({
      status: parsed.data.decision === "approved" ? "approved" : "draft",
      approved_by: parsed.data.decision === "approved" ? user.id : null,
      approved_at:
        parsed.data.decision === "approved" ? new Date().toISOString() : null,
    })
    .eq("id", article.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action:
      parsed.data.decision === "approved"
        ? "article.approved"
        : "article.returned",
    entityType: "article",
    entityId: article.id,
    metadata: { requestId: article.request_id },
  });

  if (request) {
    await notifyUser({
      userId: request.requester_id,
      type: "article_review",
      title:
        parsed.data.decision === "approved"
          ? "Article approved"
          : "Article returned",
      body:
        parsed.data.decision === "approved"
          ? `${article.title} was approved for publishing.`
          : `${article.title} was returned for more edits.`,
      data: { requestId: request.id },
    });
  }

  revalidateAdmin();
  revalidatePath(`/admin/content/${article.id}`);
  revalidatePath(`/requests/${article.request_id}`);
  return {
    success:
      parsed.data.decision === "approved"
        ? "Article approved."
        : "Article returned to draft.",
  };
}

export async function sendAnnouncementAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the announcement." };
  }

  const { user } = await requireAdmin();
  const supabase = await createClient();
  const { data: announcement, error } = await supabase
    .from("announcements")
    .insert({
      title: parsed.data.title,
      body: parsed.data.body,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !announcement) {
    return { error: error?.message ?? "The announcement could not be saved." };
  }

  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createAdminClient();
    const { data: members } = await admin
      .from("profiles")
      .select("id")
      .eq("status", "active");
    const rows = (members ?? []).map((member) => ({
      user_id: member.id,
      type: "announcement",
      title: parsed.data.title,
      body: parsed.data.body,
      data: { announcementId: announcement.id },
    }));
    for (let index = 0; index < rows.length; index += 100) {
      await admin.from("notifications").insert(rows.slice(index, index + 100));
    }
  }

  await writeAuditLog({
    action: "announcement.sent",
    entityType: "announcement",
    entityId: announcement.id,
    metadata: { title: parsed.data.title },
  });

  revalidateAdmin();
  return { success: "Announcement sent." };
}

export async function saveSiteSettingsAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the site settings." };
  }

  const { user } = await requireAdmin();
  const supabase = await createClient();
  const rows = [
    { key: "site_name", value: parsed.data.siteName, updated_by: user.id },
    { key: "support_email", value: parsed.data.supportEmail, updated_by: user.id },
    {
      key: "maintenance_notice",
      value: parsed.data.maintenanceNotice,
      updated_by: user.id,
    },
  ];

  const { error } = await supabase.from("site_settings").upsert(rows);
  if (error) {
    return { error: error.message };
  }

  await writeAuditLog({
    action: "settings.updated",
    entityType: "site_settings",
    metadata: { siteName: parsed.data.siteName },
  });

  revalidateAdmin();
  return { success: "Settings saved." };
}

export async function saveEmailTemplateAction(
  input: unknown,
): Promise<AdminActionResult> {
  const parsed = emailTemplateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the template." };
  }

  const { user } = await requireAdmin();
  const supabase = await createClient();
  const { data: template, error } = await supabase
    .from("email_templates")
    .select("id, key")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (error || !template) {
    return { error: "Template not found." };
  }

  const { error: updateError } = await supabase
    .from("email_templates")
    .update({
      subject: parsed.data.subject,
      body: parsed.data.body,
      updated_by: user.id,
    })
    .eq("id", template.id);

  if (updateError) {
    return { error: updateError.message };
  }

  await writeAuditLog({
    action: "email_template.updated",
    entityType: "email_template",
    entityId: template.id,
    metadata: { key: template.key },
  });

  revalidateAdmin();
  return { success: "Template saved." };
}
