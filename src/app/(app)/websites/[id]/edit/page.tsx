import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Card } from "@/components/ui/card";
import { WebsiteForm } from "@/features/websites/components/website-form";
import { getOwnWebsite, listCategories } from "@/features/websites/queries";

export const metadata: Metadata = {
  title: "Edit website",
};

async function EditWebsiteContent({
  params,
}: {
  params: PageProps<"/websites/[id]/edit">["params"];
}) {
  const { id } = await params;
  const [website, categories] = await Promise.all([
    getOwnWebsite(id),
    listCategories(),
  ]);

  if (!website) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="Edit website"
        description="Changing the URL or domain requires ownership verification again."
      />
      <Card className="max-w-3xl">
        <WebsiteForm categories={categories} website={website} />
      </Card>
    </>
  );
}

export default function EditWebsitePage({
  params,
}: PageProps<"/websites/[id]/edit">) {
  return (
    <Suspense fallback={<LoadingState label="Loading website" />}>
      <EditWebsiteContent params={params} />
    </Suspense>
  );
}
