import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import {
  ChangePasswordForm,
  SettingsForm,
  SignOutButton,
} from "@/features/auth/components/settings-forms";
import { PushEnable } from "@/features/notifications/components/push-enable";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const { profile } = await requireProfile();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Account and security preferences."
      />
      <div className="grid max-w-xl gap-4">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Account</h2>
          <SettingsForm
            displayName={profile.display_name ?? ""}
            emailNotifications={profile.email_notifications}
          />
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Browser notifications</h2>
          <PushEnable publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY} />
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Password</h2>
          <ChangePasswordForm />
        </Card>
        <Card>
          <h2 className="mb-4 text-lg font-semibold">Session</h2>
          <SignOutButton />
        </Card>
      </div>
    </>
  );
}
