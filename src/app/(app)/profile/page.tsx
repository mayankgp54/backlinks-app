import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { TrustBadge } from "@/features/trust/components/trust-badge";
import { getTrustResult } from "@/features/trust/queries";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const { profile, user } = await requireProfile();
  const trust = await getTrustResult(user.id);

  return (
    <>
      <PageHeader
        title="Profile"
        description="Your public name and account details."
      />
      <Card className="mb-4 max-w-xl space-y-3">
        <TrustBadge trust={trust} />
        <p className="text-sm leading-6 text-muted-foreground">
          {trust.reasons.join(" · ")}
        </p>
        <p className="text-xs text-muted-foreground">
          A verified account needs an active status, at least one ownership-verified
          website, a trust score of 40 or higher, and no open quality flags.
        </p>
      </Card>
      <Card className="max-w-xl">
        <p className="mb-4 text-sm text-muted-foreground">{profile.email}</p>
        <ProfileForm
          displayName={profile.display_name ?? ""}
          bio={profile.bio ?? ""}
        />
      </Card>
    </>
  );
}
