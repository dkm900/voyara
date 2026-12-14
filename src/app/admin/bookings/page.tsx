import type { Metadata } from "next";
import { AdminBookingsClient } from "@/components/admin/AdminBookingsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage bookings" };

export default function AdminBookingsPage() {
  return <AdminBookingsClient />;
}
