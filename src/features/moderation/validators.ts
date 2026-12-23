import { z } from "zod";

export const reportSchema = z
  .object({
    reportedUserId: z.string().uuid().optional().or(z.literal("")),
    reportedWebsiteId: z.string().uuid().optional().or(z.literal("")),
    reason: z.string().trim().min(3, "Enter a short reason.").max(120),
    description: z.string().trim().max(2000).optional().or(z.literal("")),
  })
  .refine(
    (value) => Boolean(value.reportedUserId || value.reportedWebsiteId),
    "Choose a user or website to report.",
  );

export const disputeSchema = z.object({
  requestId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(10, "Explain the dispute in at least 10 characters.")
    .max(1000),
});

export const completeRequestSchema = z.object({
  requestId: z.string().uuid(),
});

export const reviewSchema = z.object({
  requestId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
});
