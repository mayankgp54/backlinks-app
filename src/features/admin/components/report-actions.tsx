"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  updateReportAdminAction,
  updateReportStatusAction,
} from "@/features/admin/actions";
import type { AdminReport, AdminStaff } from "@/features/admin/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function ReportActions({
  report,
  staff,
}: {
  report: AdminReport;
  staff: AdminStaff[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [assignedTo, setAssignedTo] = useState(report.assigned_to ?? "");
  const [notes, setNotes] = useState(report.admin_notes ?? "");

  return (
    <div className="space-y-3">
      <Select
        aria-label={`Status for report ${report.id}`}
        defaultValue={report.status}
        disabled={pending}
        onChange={async (event) => {
          setPending(true);
          setError(null);
          const result = await updateReportStatusAction({
            reportId: report.id,
            status: event.target.value,
          });
          if (result.error) setError(result.error);
          setPending(false);
          router.refresh();
        }}
      >
        <option value="open">Open</option>
        <option value="under_review">Under review</option>
        <option value="resolved">Resolved</option>
        <option value="dismissed">Dismissed</option>
      </Select>
      <Select
        aria-label={`Assignee for report ${report.id}`}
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
        aria-label={`Notes for report ${report.id}`}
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
          const result = await updateReportAdminAction({
            reportId: report.id,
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
