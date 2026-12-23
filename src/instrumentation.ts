export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }

  if (process.env.NEXT_PHASE === "phase-production-build") {
    return;
  }

  void import("@/lib/auth/ensure-static-admin")
    .then(({ ensureStaticAdmin }) => ensureStaticAdmin())
    .catch((error) => {
      console.error(
        error instanceof Error
          ? error.message
          : "The static admin account could not be created.",
      );
    });
}
