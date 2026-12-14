import type { Metadata } from "next";
import { WishlistClient } from "@/components/dashboard/WishlistClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Wishlist" };

export default function WishlistPage() {
  return (
    <div>
      <WishlistClient />
    </div>
  );
}
