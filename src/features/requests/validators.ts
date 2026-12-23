import { z } from "zod";

export const createRequestSchema = z.object({
  requesterWebsiteId: z.string().uuid("Choose one of your approved websites."),
  targetWebsiteId: z.string().uuid("Choose a marketplace website."),
  targetPageUrl: z.string().trim().min(4, "Enter the target page URL."),
  anchorText: z
    .string()
    .trim()
    .min(1, "Enter the anchor text.")
    .max(120, "Use 120 characters or fewer."),
  relValue: z.enum(["sponsored", "nofollow"]),
  placementType: z.enum(["guest_post", "link_insert"]),
  message: z.string().trim().max(1000, "Use 1000 characters or fewer."),
  returnPageUrl: z.string().trim().min(4, "Enter the page on your website for the return link."),
  returnAnchorText: z
    .string()
    .trim()
    .min(1, "Enter the return anchor text.")
    .max(120, "Use 120 characters or fewer."),
});

export const requestDecisionSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["accepted", "rejected", "cancelled"]),
});

export const sendMessageSchema = z.object({
  requestId: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Enter a message.")
    .max(4000, "Use 4000 characters or fewer."),
});
