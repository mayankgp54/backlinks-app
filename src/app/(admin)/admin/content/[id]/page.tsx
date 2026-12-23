import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ArticleReviewActions } from "@/features/admin/components/article-review-actions";
import { getAdminArticle } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Review article",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function ArticleDetailContent({
  params,
}: {
  params: PageProps<"/admin/content/[id]">["params"];
}) {
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();
  const article = await getAdminArticle(id);
  if (!article) notFound();

  return (
    <>
      <PageHeader
        title={article.title || "Untitled article"}
        description={article.request?.anchor_text ?? "Placement article"}
      />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <Badge>{article.status.replace("_", " ")}</Badge>
          <p className="text-sm text-muted-foreground">
            Updated {formatUtc(article.updated_at)}
          </p>
          <div className="whitespace-pre-wrap text-sm leading-6">{article.body}</div>
          <Link href="/admin/content" className="text-sm font-medium text-primary">
            Back to content review
          </Link>
        </Card>
        <Card>
          {article.status === "in_review" ? (
            <ArticleReviewActions articleId={article.id} />
          ) : (
            <p className="text-sm text-muted-foreground">
              This article is {article.status.replace("_", " ")}.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}

export default function AdminArticleDetailPage({
  params,
}: PageProps<"/admin/content/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading article" />}>
      <ArticleDetailContent params={params} />
    </Suspense>
  );
}
