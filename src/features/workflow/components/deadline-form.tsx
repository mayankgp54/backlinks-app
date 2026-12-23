"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { saveDeadlineAction } from "@/features/workflow/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function DeadlineForm({
  requestId,
  dueAt,
}: {
  requestId: string;
  dueAt?: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState(dueAt ? dueAt.slice(0, 16) : "");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const result = await saveDeadlineAction({ requestId, dueAt: value });
        setMessage(result.error ?? result.success ?? null);
        router.refresh();
      }}
    >
      <Field id="deadline" label="Deadline">
        <Input
          id="deadline"
          type="datetime-local"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      {message ? <p className="text-sm">{message}</p> : null}
      <Button type="submit" variant="secondary">
        Save deadline
      </Button>
    </form>
  );
}
