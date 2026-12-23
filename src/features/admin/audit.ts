import "server-only";

import { headers } from "next/headers";

import { requireAdmin } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export async function writeAuditLog(input: {
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}) {
  const { user } = await requireAdmin();
  const supabase = await createClient();
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  const ipAddress = forwarded?.split(",")[0]?.trim() || headerStore.get("x-real-ip");

  const { error } = await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
    ip_address: ipAddress,
  });

  if (error) {
    throw new Error(error.message);
  }
}
