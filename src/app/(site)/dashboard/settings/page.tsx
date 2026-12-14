import type { Metadata } from "next";
import { SettingsClient } from "@/components/dashboard/SettingsClient";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile settings" };

export default async function SettingsPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login?next=/dashboard/settings");
  const profile = await prisma.user.findUnique({
    where: { id: session.id },
    select: { name: true, email: true, phone: true, role: true, createdAt: true },
  });

  return (
    <SettingsClient
      profile={{
        name: profile?.name ?? session.name,
        email: profile?.email ?? session.email,
        phone: profile?.phone ?? "",
        role: profile?.role ?? "CUSTOMER",
        createdAt: (profile?.createdAt ?? new Date()).toISOString(),
      }}
    />
  );
}
