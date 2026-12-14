import type { Metadata } from "next";
import { PaymentsClient } from "@/components/dashboard/PaymentsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return <PaymentsClient />;
}
