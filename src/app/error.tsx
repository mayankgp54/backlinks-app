"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/states/error-state";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16">
      <ErrorState onRetry={retry} />
    </div>
  );
}
