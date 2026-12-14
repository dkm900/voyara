import type { Metadata } from "next";
import { AdminCouponsClient } from "@/components/admin/AdminCouponsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage coupons" };

export default function AdminCouponsPage() {
  return <AdminCouponsClient />;
}
