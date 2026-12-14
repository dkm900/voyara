"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, MapPin, Star, Users } from "lucide-react";
import { TravelImage } from "@/components/TravelImage";
import { formatINR } from "@/lib/utils";
import type { PackageCard as Pkg } from "@/types";
import { WishlistButton } from "@/components/cards/WishlistButton";

/** Tour package card — image, meta, price, rating, view-details affordance. */
export function PackageCard({ pkg, index = 0 }: { pkg: Pkg; index?: number }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 48 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay: (index % 3) * 0.1, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line/8 bg-surface shadow-card transition-shadow duration-500 hover:shadow-luxe"
    >
      <div className="relative aspect-[16/11] overflow-hidden">
        <Link href={`/packages/${pkg.slug}`} tabIndex={-1} aria-hidden>
          <TravelImage
            src={pkg.image}
            alt={pkg.name}
            className="absolute inset-0 h-full w-full"
            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 32vw"
          />
        </Link>
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
          <span className="rounded-full bg-deep/60 px-3 py-1 text-[0.6rem] font-bold tracking-widest text-paper uppercase backdrop-blur">
            {pkg.categoryName}
          </span>
          <WishlistButton packageSlug={pkg.slug} />
        </div>
        {pkg.originalPrice && pkg.originalPrice > pkg.pricePerPerson && (
          <span className="absolute bottom-3 left-3 rounded-full bg-clay px-3 py-1 text-[0.62rem] font-bold text-white uppercase">
            Save {formatINR(pkg.originalPrice - pkg.pricePerPerson)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-muted">
          <MapPin className="h-3.5 w-3.5 text-coral-dark" />
          <span className="truncate">
            {pkg.destinationName}, {pkg.destinationCountry}
          </span>
        </div>

        <h3 className="display mt-2 text-lg leading-snug font-semibold text-paper">
          <Link href={`/packages/${pkg.slug}`} className="transition-colors hover:text-coral-dark">
            {pkg.name}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {pkg.shortDescription}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-teal" />
            {pkg.durationDays} days / {pkg.durationNights ?? pkg.durationDays - 1} nights
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-teal" />
            {pkg.travelStyle ? pkg.travelStyle.toLowerCase() : "all travellers"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-coral" fill="currentColor" strokeWidth={0} />
            <b className="text-paper-2">{pkg.rating.toFixed(1)}</b>
            <span>({pkg.reviewCount})</span>
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line/8 pt-4">
          <div>
            <p className="text-[0.6rem] font-bold tracking-widest text-muted uppercase">
              Per person
            </p>
            <p className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-paper">
                {formatINR(pkg.pricePerPerson)}
              </span>
              {pkg.originalPrice && pkg.originalPrice > pkg.pricePerPerson && (
                <span className="text-xs text-muted line-through">
                  {formatINR(pkg.originalPrice)}
                </span>
              )}
            </p>
          </div>
          <Link
            href={`/packages/${pkg.slug}`}
            className="rounded-full bg-surface px-4 py-2.5 text-xs font-bold text-paper transition-all hover:bg-coral hover:text-paper"
          >
            View details
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
