import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Card } from "@/components/ui/card";
import {
  EmailTemplateForm,
  SiteSettingsForm,
} from "@/features/admin/components/settings-forms";
import { listEmailTemplates, listSiteSettings } from "@/features/admin/queries";

export const metadata: Metadata = {
  title: "Admin settings",
};

async function SettingsContent() {
  const [settings, templates] = await Promise.all([
    listSiteSettings(),
    listEmailTemplates(),
  ]);
  const values = Object.fromEntries(settings.map((item) => [item.key, item.value]));

  return (
    <>
      <PageHeader
        title="Settings"
        description="Site details and email templates. LinkBridge is currently free, so request limits are not configured here."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Site settings</h2>
          <SiteSettingsForm
            siteName={values.site_name ?? "LinkBridge"}
            supportEmail={values.support_email ?? ""}
            maintenanceNotice={values.maintenance_notice ?? ""}
          />
        </Card>
        <div className="space-y-4">
          {templates.map((template) => (
            <Card key={template.id}>
              <EmailTemplateForm template={template} />
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading settings" />}>
      <SettingsContent />
    </Suspense>
  );
}
