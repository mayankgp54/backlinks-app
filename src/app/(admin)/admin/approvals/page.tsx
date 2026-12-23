import { redirect } from "next/navigation";

export default function AdminApprovalsRedirect() {
  redirect("/admin/websites?status=pending");
}
