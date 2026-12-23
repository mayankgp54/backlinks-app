"use client";

import { useState } from "react";

import { resendVerificationAction } from "@/features/auth/actions";
import { Button } from "@/components/ui/button";

export function VerifyEmailPanel({ email }: { email?: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-muted-foreground">
        {email
          ? `We sent a verification link to ${email}. Open that link to activate your account.`
          : "Open the verification link in your email to activate your account."}
      </p>
      {error ? (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-success" role="status">
          {message}
        </p>
      ) : null}
      <Button
        type="button"
        className="w-full"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          setError(null);
          setMessage(null);
          const result = await resendVerificationAction(email);
          if (result.error) setError(result.error);
          if (result.success) setMessage(result.success);
          setPending(false);
        }}
      >
        Resend verification email
      </Button>
    </div>
  );
}
