import { z } from "zod";

export const userStatusSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(["active", "suspended", "banned"]),
});

export const userRoleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["user", "admin"]),
});

export const websiteReviewSchema = z.object({
  websiteId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const categorySchema = z.object({
  id: z.string().uuid().optional().or(z.literal("")),
  name: z.string().trim().min(2, "Enter a category name.").max(80),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase slug with hyphens.")
    .max(80),
  description: z.string().trim().max(240).optional().or(z.literal("")),
});

export const categoryDeleteSchema = z.object({
  id: z.string().uuid(),
});

export const categoryActiveSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean(),
});

export const reportStatusSchema = z.object({
  reportId: z.string().uuid(),
  status: z.enum(["open", "under_review", "resolved", "dismissed"]),
});

export const reportAdminSchema = z.object({
  reportId: z.string().uuid(),
  assignedTo: z.string().uuid().optional().or(z.literal("")),
  adminNotes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const disputeResolveSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["completed", "cancelled", "restore"]),
});

export const disputeAdminSchema = z.object({
  requestId: z.string().uuid(),
  assignedTo: z.string().uuid().optional().or(z.literal("")),
  adminNotes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const requestCancelSchema = z.object({
  requestId: z.string().uuid(),
  reason: z.string().trim().min(5, "Enter a cancel reason.").max(500),
});

export const articleReviewSchema = z.object({
  articleId: z.string().uuid(),
  decision: z.enum(["approved", "draft"]),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3, "Enter a title.").max(120),
  body: z.string().trim().min(3, "Enter the announcement.").max(2000),
});

export const siteSettingsSchema = z.object({
  siteName: z.string().trim().min(2, "Enter a site name.").max(80),
  supportEmail: z
    .string()
    .trim()
    .max(120)
    .refine((value) => value === "" || z.string().email().safeParse(value).success, {
      message: "Enter a valid support email.",
    }),
  maintenanceNotice: z.string().trim().max(500),
});

export const emailTemplateSchema = z.object({
  id: z.string().uuid(),
  subject: z.string().trim().min(2, "Enter a subject.").max(180),
  body: z.string().trim().min(2, "Enter the template body.").max(4000),
});
