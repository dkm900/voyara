import type { Metadata } from "next";
import { BookingsClient } from "@/components/dashboard/BookingsClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My bookings" };

export default function BookingsPage() {
  return <BookingsClient />;
}
