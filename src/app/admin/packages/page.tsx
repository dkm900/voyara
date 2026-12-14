import type { Metadata } from "next";
import { AdminPackagesClient } from "@/components/admin/AdminPackagesClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage packages" };

export default function AdminPackagesPage() {
  return <AdminPackagesClient />;
}
