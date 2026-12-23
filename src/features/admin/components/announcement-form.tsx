"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { sendAnnouncementAction } from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function AnnouncementForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!window.confirm("Send this announcement to every active member?")) {
          return;
        }
        setPending(true);
        setError(null);
        setSuccess(null);
        const result = await sendAnnouncementAction({ title, body });
        if (result.error) setError(result.error);
        else {
          setSuccess(result.success ?? "Announcement sent.");
          setTitle("");
          setBody("");
        }
        setPending(false);
        router.refresh();
      }}
    >
      <Field id="announcementTitle" label="Title">
        <Input
          id="announcementTitle"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </Field>
      <Field id="announcementBody" label="Message">
        <Textarea
          id="announcementBody"
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        Send announcement
      </Button>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? <p className="text-sm text-success">{success}</p> : null}
    </form>
  );
}
