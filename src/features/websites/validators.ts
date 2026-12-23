import { z } from "zod";

import { countries, languages } from "@/config/locales";

const languageCodes = languages.map((item) => item.code) as [
  string,
  ...string[],
];
const countryCodes = countries.map((item) => item.code) as [string, ...string[]];

export const websiteSchema = z.object({
  url: z.string().trim().min(4, "Enter the website URL."),
  name: z.string().trim().min(2, "Enter the website name.").max(120),
  categoryId: z.string().uuid("Choose a category."),
  niche: z.string().trim().min(2, "Enter the niche.").max(80),
  language: z.enum(languageCodes),
  country: z.enum(countryCodes),
  description: z
    .string()
    .trim()
    .min(20, "Enter at least 20 characters.")
    .max(1000),
  monthlyTraffic: z.string().trim(),
  domainRating: z.string().trim(),
  acceptsGuestPosts: z.boolean(),
  acceptsLinkInserts: z.boolean(),
  preferredRel: z.enum(["sponsored", "nofollow", "either"]),
  publisherGuidelines: z.string().trim().max(1000).optional().or(z.literal("")),
}).refine(
  (value) => value.acceptsGuestPosts || value.acceptsLinkInserts,
  {
    message: "Accept at least one placement type.",
    path: ["acceptsGuestPosts"],
  },
);

export const verifyWebsiteSchema = z.object({
  websiteId: z.string().uuid(),
  method: z.enum(["meta", "dns"]),
});

export function parseOptionalInt(
  value: string,
  label: string,
  max?: number,
) {
  if (!value) return { value: null as number | null };
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || (max !== undefined && parsed > max)) {
    return {
      error:
        max === undefined
          ? `${label} must be a whole number.`
          : `${label} must be between 0 and ${max}.`,
    };
  }
  return { value: parsed };
}
