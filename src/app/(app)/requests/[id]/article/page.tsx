import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArticleEditor } from "@/features/workflow/components/article-editor";
import { getArticleForRequest } from "@/features/workflow/queries";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Article editor",
};

async function ArticleContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await requireProfile();
  const { id } = await params;
  const data = await getArticleForRequest(id);
  if (!data) notFound();

  return (
    <>
      <PageHeader
        title="Article editor"
        description={`Draft, comments, and editor approval for “${data.request.anchor_text}”.`}
        actions={
          <Link href={`/requests/${id}`}>
            <Button variant="secondary">Back to request</Button>
          </Link>
        }
      />
      <Card>
        <ArticleEditor
          requestId={id}
          isPublisher={data.request.recipient_id === user.id}
          article={data.article}
          revisions={data.revisions}
          comments={data.comments}
        />
      </Card>
    </>
  );
}

export default function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading article" />}>
      <ArticleContent params={params} />
    </Suspense>
  );
}
