import type { Metadata } from "next";

import { SignOutButton } from "@/features/auth/components/settings-forms";
import { AuthShell } from "@/features/auth/components/auth-shell";

export const metadata: Metadata = {
  title: "Account disabled",
};

export default function AccountDisabledPage() {
  return (
    <AuthShell
      title="Account disabled"
      description="This account is suspended or banned. Contact LinkBridge if you think this is a mistake."
    >
      <SignOutButton />
    </AuthShell>
  );
}
