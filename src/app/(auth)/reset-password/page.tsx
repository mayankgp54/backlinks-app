import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getCurrentUser } from "@/lib/auth/dal";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
};

export const instant = false;

async function ResetPasswordContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <AuthShell
      title="Reset password"
      description="Choose a new password for your LinkBridge account."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthShell
          title="Reset password"
          description="Choose a new password for your LinkBridge account."
        >
          <ResetPasswordForm />
        </AuthShell>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
