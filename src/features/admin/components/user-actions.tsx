"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  updateUserRoleAction,
  updateUserStatusAction,
} from "@/features/admin/actions";
import type { AdminProfile } from "@/features/admin/types";
import { Select } from "@/components/ui/select";
import { isStaticAdminEmail } from "@/config/static-admin";

export function UserActions({
  user,
  currentUserId,
}: {
  user: AdminProfile;
  currentUserId: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isSelf = user.id === currentUserId;
  const isStaticAdmin = isStaticAdminEmail(user.email);
  const locked = pending || isSelf || isStaticAdmin;

  async function run(action: () => Promise<{ error?: string }>) {
    setPending(true);
    setError(null);
    const result = await action();
    if (result.error) setError(result.error);
    setPending(false);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Select
          aria-label={`Status for ${user.email}`}
          defaultValue={user.status}
          disabled={locked}
          onChange={(event) => {
            const next = event.target.value;
            if (
              next !== "active" &&
              !window.confirm(`Change this account to ${next}?`)
            ) {
              event.target.value = user.status;
              return;
            }
            run(() =>
              updateUserStatusAction({
                userId: user.id,
                status: next,
              }),
            );
          }}
        >
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
        </Select>
        <Select
          aria-label={`Role for ${user.email}`}
          defaultValue={user.role}
          disabled={locked}
          onChange={(event) => {
            const next = event.target.value;
            if (!window.confirm(`Change this account role to ${next}?`)) {
              event.target.value = user.role;
              return;
            }
            run(() =>
              updateUserRoleAction({
                userId: user.id,
                role: next,
              }),
            );
          }}
        >
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </Select>
      </div>
      {isStaticAdmin ? (
        <p className="text-sm text-muted-foreground">
          This static admin account stays active.
        </p>
      ) : null}
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
