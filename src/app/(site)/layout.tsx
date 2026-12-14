import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      {/* Pages own their top padding: the home hero sits under the fixed nav. */}
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
