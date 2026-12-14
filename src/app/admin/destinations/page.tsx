import type { Metadata } from "next";
import { AdminDestinationsClient } from "@/components/admin/AdminDestinationsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage destinations" };

export default function AdminDestinationsPage() {
  return <AdminDestinationsClient />;
}
