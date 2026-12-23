import { redirect } from "next/navigation";

export default async function AdminApprovalDetailRedirect({
  params,
}: PageProps<"/admin/approvals/[id]">) {
  const { id } = await params;
  redirect(`/admin/websites/${id}`);
}
