import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { WebsiteForm } from "@/features/websites/components/website-form";
import { listCategories } from "@/features/websites/queries";

export const metadata: Metadata = {
  title: "Add website",
};

export default async function NewWebsitePage() {
  const categories = await listCategories();

  return (
    <>
      <PageHeader
        title="Add website"
        description="List a site you control. Duplicate domains are blocked."
      />
      <Card className="max-w-3xl">
        {categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Categories are not available yet. Run the LinkBridge SQL migrations
            in Supabase, then reload this page.
          </p>
        ) : (
          <WebsiteForm categories={categories} />
        )}
      </Card>
    </>
  );
}
