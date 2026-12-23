import type { Metadata } from "next";
import Link from "next/link";
import { Globe } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { WebsitesTable } from "@/features/websites/components/websites-table";
import { getUserPreferences } from "@/features/preferences/queries";
import { listOwnWebsites } from "@/features/websites/queries";

export const metadata: Metadata = {
  title: "My websites",
};

export default async function WebsitesPage() {
  const [websites, preferences] = await Promise.all([
    listOwnWebsites(),
    getUserPreferences(),
  ]);

  return (
    <>
      <PageHeader
        title="My websites"
        description="Add more than one site. Each domain can be listed only once."
        actions={
          <Link href="/websites/new">
            <Button>Add website</Button>
          </Link>
        }
      />
      {websites.length === 0 ? (
        <EmptyState
          icon={<Globe className="h-6 w-6" aria-hidden="true" />}
          title="No websites yet"
          description="Add a site you control, then verify ownership with a meta tag or DNS TXT record."
          action={
            <Link href="/websites/new">
              <Button>Add website</Button>
            </Link>
          }
        />
      ) : (
        <WebsitesTable
          websites={websites}
          initialVisible={preferences.table_columns.websites}
        />
      )}
    </>
  );
}
