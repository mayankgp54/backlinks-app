import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { VerifyEmailPanel } from "@/features/auth/components/verify-email-panel";

export const metadata: Metadata = {
  title: "Verify email",
};

async function VerifyEmailContent({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <AuthShell
      title="Verify your email"
      description="Confirm your email address before using the member area."
    >
      <VerifyEmailPanel email={email} />
    </AuthShell>
  );
}

export default function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AuthShell
          title="Verify your email"
          description="Confirm your email address before using the member area."
        >
          <VerifyEmailPanel />
        </AuthShell>
      }
    >
      <VerifyEmailContent searchParams={searchParams} />
    </Suspense>
  );
}
