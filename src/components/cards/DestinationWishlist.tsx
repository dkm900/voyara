"use client";

import { WishlistButton } from "./WishlistButton";
import { Heart } from "lucide-react";

/** Larger wishlist control used on destination detail headers. */
export function DestinationWishlist({ slug }: { slug: string }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-paper/25 bg-night/10 py-1.5 pr-4 pl-1.5 backdrop-blur">
      <WishlistButton
        destinationSlug={slug}
        className="h-9 w-9 bg-coral/20 text-coral-light"
      />
      <span className="text-xs font-bold tracking-widest text-paper uppercase">
        Save
      </span>
      <Heart className="hidden h-0 w-0" aria-hidden />
    </div>
  );
}
