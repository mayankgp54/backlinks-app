import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { MatchAlertsList } from "@/features/matching/components/match-alerts";
import { listMatchAlerts } from "@/features/matching/queries";

export const metadata: Metadata = {
  title: "Match alerts",
};

async function AlertsContent() {
  const alerts = await listMatchAlerts();

  return (
    <>
      <PageHeader
        title="Match alerts"
        description="Newly approved websites that match a saved marketplace search."
        actions={
          <Link href="/marketplace">
            <Button variant="secondary">Back to marketplace</Button>
          </Link>
        }
      />
      <MatchAlertsList alerts={alerts} />
    </>
  );
}

export default function MatchAlertsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading match alerts" />}>
      <AlertsContent />
    </Suspense>
  );
}
