import type { Metadata } from "next";
import { MyReviewsClient } from "@/components/dashboard/MyReviewsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My reviews" };

export default function MyReviewsPage() {
  return <MyReviewsClient />;
}
