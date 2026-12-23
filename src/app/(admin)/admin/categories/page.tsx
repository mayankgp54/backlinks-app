import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { CategoryManager } from "@/features/admin/components/category-manager";
import { listAdminCategories } from "@/features/admin/queries";

export const metadata: Metadata = {
  title: "Categories",
};

async function CategoriesContent() {
  const categories = await listAdminCategories();

  return (
    <>
      <PageHeader
        title="Categories"
        description="Add, edit, or disable marketplace categories used when members list a website."
      />
      <CategoryManager categories={categories} />
    </>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading categories" />}>
      <CategoriesContent />
    </Suspense>
  );
}
