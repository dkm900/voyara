"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CalendarDays,
  ChevronDown,
  Minus,
  Plus,
  Star,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { formatINR, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { TravelDateDto } from "@/types";

const TAX_RATE = 0.12; // display-only estimate — the server recomputes at booking time

type Props = {
  pkg: {
    slug: string;
    name: string;
    pricePerPerson: number;
    originalPrice?: number | null;
    childPrice?: number | null;
    minTravellers: number;
    maxTravellers?: number | null;
    durationDays: number;
    rating: number;
    reviewCount: number;
    dates: TravelDateDto[];
  };
};

/**
 * Sticky booking widget — selects date + party size, shows a live estimate,
 * then hands off to the full booking flow (traveller details → coupon →
 * demo payment). Prices shown are estimates; the server is authoritative.
 */
export function BookingCard({ pkg }: Props) {
  const router = useRouter();
  const [dateId, setDateId] = useState(pkg.dates[0]?.id ?? "");
  const [adults, setAdults] = useState(Math.max(pkg.minTravellers, 2));
  const [children, setChildren] = useState(0);
  const [open, setOpen] = useState(false);

  const selected = pkg.dates.find((d) => d.id === dateId);
  const perChild = pkg.childPrice ?? Math.round(pkg.pricePerPerson * 0.5);
  const total = adults * pkg.pricePerPerson + children * perChild;
  const tax = Math.round(total * TAX_RATE);
  const grand = total + tax;
  const totalPax = adults + children;

  const errors = useMemo(() => {
    const list: string[] = [];
    if (!selected) list.push("Pick a departure date.");
    if (totalPax < pkg.minTravellers)
      list.push(`Minimum ${pkg.minTravellers} traveller(s) for this trip.`);
    if (pkg.maxTravellers && totalPax > pkg.maxTravellers)
      list.push(`Maximum ${pkg.maxTravellers} travellers.`);
    if (selected && totalPax > selected.seatsLeft)
      list.push(`Only ${selected.seatsLeft} seats left on this date.`);
    return list;
  }, [selected, totalPax, pkg]);

  const proceed = () => {
    if (errors.length) return;
    const q = new URLSearchParams({
      date: dateId,
      adults: String(adults),
      children: String(children),
    });
    router.push(`/booking/${pkg.slug}?${q.toString()}`);
  };

  const step = (
    setter: (fn: (v: number) => number) => void,
    value: number,
    min: number,
    max: number,
    label: string,
  ) => (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => setter((v) => Math.max(min, v - 1))}
        disabled={value <= min}
        className="grid h-9 w-9 place-items-center rounded-full border border-line/15 text-paper-2 transition hover:border-coral hover:text-coral-dark disabled:opacity-35"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-6 text-center text-base font-bold text-paper">{value}</span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => setter((v) => Math.min(max, v + 1))}
        disabled={value >= max}
        className="grid h-9 w-9 place-items-center rounded-full border border-line/15 text-paper-2 transition hover:border-coral hover:text-coral-dark disabled:opacity-35"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  const maxAdults = Math.min(
    20,
    selected ? Math.max(pkg.minTravellers, selected.seatsLeft - children) : 20,
    pkg.maxTravellers ?? 20,
  );
  const maxChildren = Math.min(
    10,
    selected ? Math.max(0, selected.seatsLeft - adults) : 10,
    pkg.maxTravellers ?? 10,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden rounded-3xl border border-line/10 bg-surface shadow-luxe"
    >
      {/* price head */}
      <div className="bg-surface px-6 py-5 text-paper">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[0.62rem] font-bold tracking-widest text-paper/55 uppercase">
              From / person
            </p>
            <p className="display mt-1 text-3xl font-semibold text-coral-light">
              {formatINR(pkg.pricePerPerson)}
            </p>
            {pkg.originalPrice && pkg.originalPrice > pkg.pricePerPerson && (
              <p className="text-xs text-paper/50 line-through">
                {formatINR(pkg.originalPrice)}
              </p>
            )}
          </div>
          <div className="text-right text-xs text-paper/70">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 text-coral" fill="currentColor" strokeWidth={0} />
              <b className="text-paper">{pkg.rating.toFixed(1)}</b> ({pkg.reviewCount})
            </span>
            <p className="mt-1">
              {pkg.durationDays} days · {pkg.dates.length} dates
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-6">
        {/* date */}
        <div className="relative">
          <p className="mb-2 text-[0.68rem] font-bold tracking-widest text-muted uppercase">
            Departure date
          </p>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex w-full items-center gap-3 rounded-2xl border border-line/12 bg-night-2 px-4 py-3 text-left transition hover:border-coral"
          >
            <CalendarDays className="h-4.5 w-4.5 shrink-0 text-coral-dark" />
            <span className="flex-1">
              <span className="block text-sm font-semibold text-paper">
                {selected ? formatDate(selected.date) : "Choose a date"}
              </span>
              {selected && (
                <span
                  className={cn(
                    "text-xs",
                    selected.seatsLeft <= 5 ? "font-bold text-clay" : "text-muted",
                  )}
                >
                  {selected.seatsLeft <= 5
                    ? `Only ${selected.seatsLeft} seats left`
                    : `${selected.seatsLeft} seats available`}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-180")}
            />
          </button>
          {open && (
            <motion.ul
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-x-0 top-full z-20 mt-2 max-h-56 overflow-y-auto rounded-2xl border border-line/10 bg-surface p-1.5 shadow-luxe"
            >
              {pkg.dates.length === 0 && (
                <li className="px-4 py-3 text-sm text-muted">
                  No upcoming dates — check back soon.
                </li>
              )}
              {pkg.dates.map((d) => (
                <li key={d.id}>
                  <button
                    onClick={() => {
                      setDateId(d.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition",
                      d.id === dateId
                        ? "bg-coral/15 font-semibold text-coral-dark"
                        : "text-paper-2 hover:bg-surface/6",
                    )}
                  >
                    <span>{formatDate(d.date)}</span>
                    <span
                      className={cn(
                        "text-xs",
                        d.seatsLeft <= 5 ? "font-bold text-clay" : "text-muted",
                      )}
                    >
                      {d.seatsLeft} left
                    </span>
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </div>

        {/* travellers */}
        <div>
          <p className="mb-2 text-[0.68rem] font-bold tracking-widest text-muted uppercase">
            Travellers
          </p>
          <div className="space-y-3 rounded-2xl border border-line/12 bg-night-2 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-paper">
                <Users className="h-4 w-4 text-coral-dark" /> Adults
                <span className="text-xs font-normal text-muted">(12+ yrs)</span>
              </span>
              {step(setAdults, adults, Math.max(1, pkg.minTravellers - children), Math.max(1, maxAdults), "adults")}
            </div>
            <div className="flex items-center justify-between border-t border-line/8 pt-3">
              <span className="flex items-center gap-2 text-sm font-semibold text-paper">
                <Users className="h-4 w-4 text-teal" /> Children
                <span className="text-xs font-normal text-muted">(2–11 yrs)</span>
              </span>
              {step(setChildren, children, 0, Math.max(0, maxChildren), "children")}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">
            Children pay {formatINR(perChild)} · min {pkg.minTravellers} traveller
            {pkg.minTravellers > 1 ? "s" : ""}
            {pkg.maxTravellers ? ` · max ${pkg.maxTravellers}` : ""}
          </p>
        </div>

        {/* estimate */}
        <div className="space-y-1.5 border-t border-dashed border-line/15 pt-4 text-sm">
          <Row label={`Base (${adults}× ${formatINR(pkg.pricePerPerson)}${children ? ` + ${children}× ${formatINR(perChild)}` : ""})`} value={formatINR(total)} />
          <Row label="Taxes & fees (est. 12%)" value={formatINR(tax)} />
          <div className="flex items-center justify-between border-t border-line/10 pt-2.5">
            <span className="font-bold text-paper">Estimated total</span>
            <span className="text-lg font-bold text-paper">{formatINR(grand)}</span>
          </div>
        </div>

        {errors.length > 0 && (
          <ul className="space-y-1 rounded-xl bg-clay/10 px-3 py-2.5 text-xs text-clay">
            {errors.map((e) => (
              <li key={e}>• {e}</li>
            ))}
          </ul>
        )}

        <Button
          size="lg"
          className="w-full"
          disabled={errors.length > 0}
          onClick={proceed}
        >
          <Zap className="h-4 w-4" /> Book this trip
        </Button>
        <p className="text-center text-[0.65rem] text-muted">
          You&apos;ll enter traveller details next · demo checkout, no real payment
        </p>
      </div>
    </motion.div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-muted">
      <span className="truncate pr-3">{label}</span>
      <span className="shrink-0 font-semibold text-paper-2">{value}</span>
    </div>
  );
}
