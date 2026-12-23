import { getAdminAnalytics, getMemberAnalytics, toCsv } from "@/features/analytics/queries";
import { getCurrentProfile } from "@/lib/auth/dal";

export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile || profile.status !== "active") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") === "admin" ? "admin" : "member";
  const kind = url.searchParams.get("kind") === "links" ? "links" : "requests";

  if (scope === "admin" && profile.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = scope === "admin" ? await getAdminAnalytics() : await getMemberAnalytics();
  const rows = kind === "links" ? data.links : data.requests;
  const csv = toCsv(rows as Array<Record<string, string | number | boolean | null>>);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${scope}-${kind}.csv"`,
    },
  });
}
