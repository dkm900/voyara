import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { TokenNavGuard } from "@/components/auth/TokenNavGuard";
import { DashboardAutoRefresh } from "@/components/dashboard/DashboardAutoRefresh";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  return (
    <div className="min-h-screen bg-night pt-28 pb-24">
      <TokenNavGuard />
      <DashboardAutoRefresh />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2 text-coral-dark">My account</p>
            <h1 className="display text-[clamp(2rem,4.5vw,3rem)] font-semibold text-paper">
              Hello, {user.name.split(" ")[0]}.
            </h1>
          </div>
          <span className="rounded-full border border-line/12 bg-surface px-4 py-2 text-xs font-bold tracking-widest text-muted uppercase">
            {user.role === "ADMIN" ? "Administrator" : "Traveller"}
          </span>
        </div>

        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          <DashboardNav />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
