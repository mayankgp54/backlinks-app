import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { getCurrentProfile } from "@/lib/auth/dal";

export const instant = false;

export default async function PublicLayout({ children }: LayoutProps<"/">) {
  const profile = await getCurrentProfile();

  return (
    <>
      <PublicHeader
        signedIn={Boolean(profile)}
        displayName={profile?.display_name ?? profile?.email}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </>
  );
}
