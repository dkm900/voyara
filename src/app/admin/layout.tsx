import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { AdminNav, type AdminNavLink } from "@/components/admin/AdminNav";
import { TokenNavGuard } from "@/components/auth/TokenNavGuard";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const links: AdminNavLink[] = [
    { href: "/admin", label: "Overview", icon: "overview" },
    { href: "/admin/bookings", label: "Bookings", icon: "bookings" },
    { href: "/admin/destinations", label: "Destinations", icon: "destinations" },
    { href: "/admin/packages", label: "Packages", icon: "packages" },
    { href: "/admin/users", label: "Users", icon: "users" },
    { href: "/admin/reviews", label: "Reviews", icon: "reviews" },
    { href: "/admin/coupons", label: "Coupons", icon: "coupons" },
  ];

  return (
    <div className="min-h-screen bg-[#f2efe9]">
      <TokenNavGuard />
      {/* top bar */}
      <header className="sticky top-0 z-40 border-b border-ink-900/8 bg-ink-950/95 text-cream backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[110rem] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gold text-ink-950">
                <Compass className="h-4.5 w-4.5" />
              </span>
              <span className="display text-lg font-semibold">Voyara</span>
              <span className="rounded-full border border-gold/50 px-2.5 py-0.5 text-[0.6rem] font-bold tracking-widest text-gold uppercase">
                Admin
              </span>
            </Link>
            <span className="hidden text-xs text-ink-400 md:inline">
              Operations console
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-ink-300 sm:inline">
              {user.name}
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/25 px-4 py-2 text-xs font-bold transition hover:bg-cream hover:text-ink-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> View site
            </Link>
          </div>
        </div>
        <div className="border-t border-white/8">
          <AdminNav links={links} />
        </div>
      </header>

      <main className="mx-auto max-w-[110rem] px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
