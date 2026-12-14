import type { Metadata } from "next";
import { AdminReviewsClient } from "@/components/admin/AdminReviewsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage reviews" };

export default function AdminReviewsPage() {
  return <AdminReviewsClient />;
}
