"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireProfile } from "@/lib/auth/dal";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { normalizeWebsiteUrl } from "@/lib/websites/domain";
import { verifyDnsTxt, verifyMetaTag } from "@/lib/websites/verify";
import {
  readWebsiteImage,
  removeWebsiteImage,
  uploadWebsiteImage,
} from "@/features/websites/image";
import {
  parseOptionalInt,
  verifyWebsiteSchema,
  websiteSchema,
} from "@/features/websites/validators";

export type WebsiteActionResult = {
  error?: string;
  success?: string;
};

function missingConfig(): WebsiteActionResult {
  return {
    error: "Supabase is not configured. Add the project keys to .env.local.",
  };
}

function websiteInput(input: unknown) {
  if (typeof FormData !== "undefined" && input instanceof FormData) {
    return {
      values: {
        url: String(input.get("url") ?? ""),
        name: String(input.get("name") ?? ""),
        categoryId: String(input.get("categoryId") ?? ""),
        niche: String(input.get("niche") ?? ""),
        language: String(input.get("language") ?? ""),
        country: String(input.get("country") ?? ""),
        description: String(input.get("description") ?? ""),
        monthlyTraffic: String(input.get("monthlyTraffic") ?? ""),
        domainRating: String(input.get("domainRating") ?? ""),
        acceptsGuestPosts: input.get("acceptsGuestPosts") === "on" || input.get("acceptsGuestPosts") === "true",
        acceptsLinkInserts: input.get("acceptsLinkInserts") === "on" || input.get("acceptsLinkInserts") === "true",
        preferredRel: String(input.get("preferredRel") ?? "either"),
        publisherGuidelines: String(input.get("publisherGuidelines") ?? ""),
      },
      image: input.get("image"),
    };
  }
  return { values: input, image: null };
}

export async function createWebsiteAction(
  input: unknown,
): Promise<WebsiteActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const payload = websiteInput(input);
  const parsed = websiteSchema.safeParse(payload.values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const image = readWebsiteImage(payload.image);
  if (image.error) return { error: image.error };

  const { user } = await requireProfile();
  const limit = await checkRateLimit(`website-create:${user.id}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many websites added. Try again later." };
  }

  const traffic = parseOptionalInt(parsed.data.monthlyTraffic, "Monthly traffic");
  if (traffic.error) return { error: traffic.error };
  const rating = parseOptionalInt(parsed.data.domainRating, "Domain rating", 100);
  if (rating.error) return { error: rating.error };

  let normalized;
  try {
    normalized = normalizeWebsiteUrl(parsed.data.url);
  } catch {
    return { error: "Enter a valid website URL." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("websites")
    .insert({
      owner_id: user.id,
      category_id: parsed.data.categoryId,
      url: normalized.url,
      domain: normalized.domain,
      name: parsed.data.name,
      niche: parsed.data.niche,
      language: parsed.data.language,
      country: parsed.data.country,
      description: parsed.data.description,
      monthly_traffic: traffic.value,
      domain_rating: rating.value,
      metrics_source: "self_reported",
      accepts_guest_posts: parsed.data.acceptsGuestPosts,
      accepts_link_inserts: parsed.data.acceptsLinkInserts,
      preferred_rel: parsed.data.preferredRel,
      publisher_guidelines: parsed.data.publisherGuidelines || null,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { error: "That domain is already listed on LinkBridge." };
    }
    return { error: error.message };
  }

  if (image.file) {
    const uploaded = await uploadWebsiteImage({
      userId: user.id,
      websiteId: data.id,
      file: image.file,
    });
    if (uploaded.error || !uploaded.url) {
      revalidatePath("/websites");
      return {
        error:
          "Website saved, but the marketplace image could not be uploaded. Edit the website to try again.",
      };
    }
    const { error: imageError } = await supabase
      .from("websites")
      .update({ image_url: uploaded.url })
      .eq("id", data.id)
      .eq("owner_id", user.id);
    if (imageError) {
      revalidatePath("/websites");
      return {
        error:
          "Website saved, but the marketplace image could not be stored. Run the latest SQL migration, then edit the website.",
      };
    }
  }

  revalidatePath("/websites");
  revalidatePath("/dashboard");
  revalidatePath("/marketplace");
  redirect(`/websites/${data.id}`);
}

export async function updateWebsiteAction(
  websiteId: string,
  input: unknown,
): Promise<WebsiteActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const payload = websiteInput(input);
  const parsed = websiteSchema.safeParse(payload.values);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  const image = readWebsiteImage(payload.image);
  if (image.error) return { error: image.error };

  const { user } = await requireProfile();

  const traffic = parseOptionalInt(parsed.data.monthlyTraffic, "Monthly traffic");
  if (traffic.error) return { error: traffic.error };
  const rating = parseOptionalInt(parsed.data.domainRating, "Domain rating", 100);
  if (rating.error) return { error: rating.error };

  let normalized;
  try {
    normalized = normalizeWebsiteUrl(parsed.data.url);
  } catch {
    return { error: "Enter a valid website URL." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("websites")
    .update({
      category_id: parsed.data.categoryId,
      url: normalized.url,
      domain: normalized.domain,
      name: parsed.data.name,
      niche: parsed.data.niche,
      language: parsed.data.language,
      country: parsed.data.country,
      description: parsed.data.description,
      monthly_traffic: traffic.value,
      domain_rating: rating.value,
      accepts_guest_posts: parsed.data.acceptsGuestPosts,
      accepts_link_inserts: parsed.data.acceptsLinkInserts,
      preferred_rel: parsed.data.preferredRel,
      publisher_guidelines: parsed.data.publisherGuidelines || null,
    })
    .eq("id", websiteId)
    .eq("owner_id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "That domain is already listed on LinkBridge." };
    }
    return { error: error.message };
  }

  if (image.file) {
    const uploaded = await uploadWebsiteImage({
      userId: user.id,
      websiteId,
      file: image.file,
    });
    if (uploaded.error || !uploaded.url) {
      return { error: uploaded.error ?? "The website image could not be saved." };
    }
    const { error: imageError } = await supabase
      .from("websites")
      .update({ image_url: uploaded.url })
      .eq("id", websiteId)
      .eq("owner_id", user.id);
    if (imageError) {
      return {
        error:
          "Website details saved, but the marketplace image could not be stored. Run the latest SQL migration and try again.",
      };
    }
  }

  revalidatePath("/websites");
  revalidatePath(`/websites/${websiteId}`);
  revalidatePath("/marketplace");
  redirect(`/websites/${websiteId}`);
}

export async function deleteWebsiteAction(websiteId: string) {
  const { user } = await requireProfile();
  const supabase = await createClient();
  await removeWebsiteImage(user.id, websiteId);
  const { error } = await supabase
    .from("websites")
    .delete()
    .eq("id", websiteId)
    .eq("owner_id", user.id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/websites");
  revalidatePath("/dashboard");
  redirect("/websites");
}

export async function verifyWebsiteAction(
  input: unknown,
): Promise<WebsiteActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      error:
        "Verification needs SUPABASE_SERVICE_ROLE_KEY on the server. Add it to .env.local.",
    };
  }

  const parsed = verifyWebsiteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Choose a verification method." };
  }

  const { user } = await requireProfile();
  const limit = await checkRateLimit(`website-verify:${user.id}`, 12, 15 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many verification checks. Try again later." };
  }

  const supabase = await createClient();
  const { data: website, error } = await supabase
    .from("websites")
    .select("id, owner_id, url, domain, verification_token, status")
    .eq("id", parsed.data.websiteId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (error || !website) {
    return { error: "Website not found." };
  }

  try {
    if (parsed.data.method === "meta") {
      await verifyMetaTag(website.url, website.verification_token);
    } else {
      await verifyDnsTxt(website.domain, website.verification_token);
    }
  } catch (caught) {
    return {
      error:
        caught instanceof Error
          ? caught.message
          : "Ownership could not be verified.",
    };
  }

  const admin = createAdminClient();
  const { error: updateError } = await admin
    .from("websites")
    .update({
      verification_method: parsed.data.method,
      verified_at: new Date().toISOString(),
      status: "pending",
      rejection_reason: null,
    })
    .eq("id", website.id)
    .eq("owner_id", user.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath("/websites");
  revalidatePath(`/websites/${website.id}`);
  revalidatePath("/dashboard");
  return {
    success: "Ownership verified. An editor will review this listing next.",
  };
}
