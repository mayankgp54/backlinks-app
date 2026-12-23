"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  saveEmailTemplateAction,
  saveSiteSettingsAction,
} from "@/features/admin/actions";
import type { AdminEmailTemplate } from "@/features/admin/types";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function SiteSettingsForm({
  siteName,
  supportEmail,
  maintenanceNotice,
}: {
  siteName: string;
  supportEmail: string;
  maintenanceNotice: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(siteName);
  const [email, setEmail] = useState(supportEmail);
  const [notice, setNotice] = useState(maintenanceNotice);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        setSuccess(null);
        const result = await saveSiteSettingsAction({
          siteName: name,
          supportEmail: email,
          maintenanceNotice: notice,
        });
        if (result.error) setError(result.error);
        else setSuccess(result.success ?? "Settings saved.");
        setPending(false);
        router.refresh();
      }}
    >
      <Field id="siteName" label="Site name">
        <Input
          id="siteName"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <Field id="supportEmail" label="Support email">
        <Input
          id="supportEmail"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field
        id="maintenanceNotice"
        label="Maintenance notice"
        hint="Leave blank when the site is running normally."
      >
        <Textarea
          id="maintenanceNotice"
          value={notice}
          onChange={(event) => setNotice(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        Save settings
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

export function EmailTemplateForm({ template }: { template: AdminEmailTemplate }) {
  const router = useRouter();
  const [subject, setSubject] = useState(template.subject);
  const [body, setBody] = useState(template.body);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError(null);
        setSuccess(null);
        const result = await saveEmailTemplateAction({
          id: template.id,
          subject,
          body,
        });
        if (result.error) setError(result.error);
        else setSuccess(result.success ?? "Template saved.");
        setPending(false);
        router.refresh();
      }}
    >
      <h3 className="font-semibold">{template.name}</h3>
      <Field id={`subject-${template.id}`} label="Subject">
        <Input
          id={`subject-${template.id}`}
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        />
      </Field>
      <Field id={`body-${template.id}`} label="Body">
        <Textarea
          id={`body-${template.id}`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <Button type="submit" size="sm" disabled={pending}>
        Save template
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
