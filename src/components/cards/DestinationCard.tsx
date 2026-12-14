"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { MapPin, Star } from "lucide-react";
import { TravelImage } from "@/components/TravelImage";
import { formatINR } from "@/lib/utils";
import type { DestinationCard as Dest } from "@/types";
import { WishlistButton } from "@/components/cards/WishlistButton";

/** Rounded destination card with lift-on-hover and image zoom. */
export function DestinationCard({ dest, index = 0 }: { dest: Dest; index?: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.75, delay: (index % 3) * 0.1, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -8 }}
      className="group relative"
    >
      <Link
        href={`/destinations/${dest.slug}`}
        className="block overflow-hidden rounded-3xl bg-surface shadow-card transition-shadow duration-500 hover:shadow-luxe"
      >
        <div className="relative aspect-[4/5] sm:aspect-[5/6] lg:aspect-[4/5]">
          <TravelImage
            src={dest.image}
            alt={dest.name}
            className="absolute inset-0 h-full w-full"
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep/88 via-deep/10 to-transparent" />

          {/* top badges */}
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <span className="rounded-full bg-deep/55 px-3 py-1 text-[0.62rem] font-bold tracking-widest text-paper uppercase backdrop-blur">
              {dest.type.replace("_", " ")}
            </span>
            <WishlistButton destinationSlug={dest.slug} />
          </div>

          {/* content */}
          <div className="absolute inset-x-0 bottom-0 p-5">
            <div className="flex items-center gap-1.5 text-coral">
              <Star className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
              <span className="text-xs font-bold text-paper">
                {dest.rating.toFixed(1)}
              </span>
              <span className="text-xs text-paper/60">({dest.reviewCount})</span>
            </div>
            <h3 className="display mt-1.5 text-2xl font-semibold text-paper">{dest.name}</h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-paper/70">
              <MapPin className="h-3 w-3 text-coral" />
              {dest.city}, {dest.country}
            </p>

            <div className="mt-3.5 flex items-end justify-between border-t border-paper/15 pt-3.5">
              <span className="text-[0.62rem] font-bold tracking-widest text-paper/55 uppercase">
                Trips from
              </span>
              <span className="text-base font-bold text-coral-light">
                {formatINR(dest.priceFrom)}
                <span className="ml-1 text-[0.62rem] font-semibold text-paper/55">/person</span>
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
