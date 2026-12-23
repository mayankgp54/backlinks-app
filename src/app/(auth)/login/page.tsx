import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/states/loading-state";
import { STATIC_ADMIN_EMAIL } from "@/config/static-admin";
import { STATIC_ADMIN_PASSWORD } from "@/config/static-admin-secret";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { EnsureStaticAdmin } from "@/features/auth/components/ensure-static-admin";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <LoginForm nextPath={next} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <AuthShell
      title="Sign in"
      description="Access your websites, requests, and conversations."
    >
      <Suspense fallback={null}>
        <EnsureStaticAdmin />
      </Suspense>
      <Suspense fallback={<LoadingState label="Loading sign in" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
      {process.env.NODE_ENV !== "production" ? (
        <p className="mt-4 text-sm leading-6 text-muted-foreground">
          Admin login: {STATIC_ADMIN_EMAIL} / {STATIC_ADMIN_PASSWORD}. After
          signing in, open /admin.
        </p>
      ) : null}
    </AuthShell>
  );
}
