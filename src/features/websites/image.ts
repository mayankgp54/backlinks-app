import "server-only";

import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

export function readWebsiteImage(input: unknown) {
  if (!(input instanceof File) || input.size === 0) {
    return { file: null as File | null };
  }
  if (!ALLOWED_TYPES.has(input.type)) {
    return { error: "Use a JPG, PNG, or WebP image." };
  }
  if (input.size > MAX_BYTES) {
    return { error: "Use an image smaller than 2 MB." };
  }
  return { file: input };
}

export async function uploadWebsiteImage(input: {
  userId: string;
  websiteId: string;
  file: File;
}) {
  const extension =
    input.file.type === "image/png"
      ? "png"
      : input.file.type === "image/webp"
        ? "webp"
        : "jpg";
  const path = `${input.userId}/${input.websiteId}.${extension}`;
  const supabase = await createClient();
  const { error } = await supabase.storage
    .from("website-images")
    .upload(path, input.file, {
      upsert: true,
      contentType: input.file.type,
    });

  if (error) {
    return { error: error.message };
  }

  const { data } = supabase.storage.from("website-images").getPublicUrl(path);
  return { url: data.publicUrl };
}

export async function removeWebsiteImage(userId: string, websiteId: string) {
  const supabase = await createClient();
  await supabase.storage
    .from("website-images")
    .remove([
      `${userId}/${websiteId}.jpg`,
      `${userId}/${websiteId}.png`,
      `${userId}/${websiteId}.webp`,
    ]);
}
