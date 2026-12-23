"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { updateDisputeAdminAction } from "@/features/admin/actions";
import type { AdminDispute, AdminStaff } from "@/features/admin/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function DisputeAdminForm({
  dispute,
  staff,
}: {
  dispute: AdminDispute;
  staff: AdminStaff[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [assignedTo, setAssignedTo] = useState(dispute.dispute_assigned_to ?? "");
  const [notes, setNotes] = useState(dispute.dispute_admin_notes ?? "");

  return (
    <div className="space-y-3">
      <Select
        aria-label={`Assignee for dispute ${dispute.id}`}
        value={assignedTo}
        disabled={pending}
        onChange={(event) => setAssignedTo(event.target.value)}
      >
        <option value="">Unassigned</option>
        {staff.map((admin) => (
          <option key={admin.id} value={admin.id}>
            {admin.display_name ?? admin.email}
          </option>
        ))}
      </Select>
      <Textarea
        aria-label={`Notes for dispute ${dispute.id}`}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Admin notes"
      />
      <Button
        type="button"
        size="sm"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          const result = await updateDisputeAdminAction({
            requestId: dispute.id,
            assignedTo,
            adminNotes: notes,
          });
          if (result.error) setError(result.error);
          setPending(false);
          router.refresh();
        }}
      >
        Save assignment
      </Button>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
