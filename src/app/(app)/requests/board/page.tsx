import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { KanbanBoard } from "@/features/workflow/components/kanban-board";
import { listRequests } from "@/features/requests/queries";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Request board",
};

async function BoardContent() {
  const { user } = await requireProfile();
  const requests = await listRequests("all");

  return (
    <>
      <PageHeader
        title="Request board"
        description="A kanban view of existing request statuses. Open a card to accept, publish, or dispute as usual."
        actions={
          <>
            <Link href="/requests">
              <Button variant="secondary">List view</Button>
            </Link>
          </>
        }
      />
      <KanbanBoard requests={requests} userId={user.id} />
    </>
  );
}

export default function RequestBoardPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading board" />}>
      <BoardContent />
    </Suspense>
  );
}
