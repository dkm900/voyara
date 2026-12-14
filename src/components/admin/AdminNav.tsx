"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarRange,
  LayoutDashboard,
  MapPinned,
  MessageSquareText,
  Package,
  Ticket,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = {
  overview: LayoutDashboard,
  bookings: CalendarRange,
  destinations: MapPinned,
  packages: Package,
  users: Users,
  reviews: MessageSquareText,
  coupons: Ticket,
} as const;

type IconKey = keyof typeof ICONS;

export type AdminNavLink = {
  href: string;
  label: string;
  icon: IconKey;
};

/** Horizontally scrollable admin section nav with animated active pill. */
export function AdminNav({ links }: { links: AdminNavLink[] }) {
  const pathname = usePathname();
  return (
    <nav
      className="mx-auto flex max-w-[110rem] gap-1 overflow-x-auto px-4 py-2 sm:px-6"
      aria-label="Admin sections"
    >
      {links.map((l) => {
        const active = pathname === l.href;
        const Icon = ICONS[l.icon];
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold tracking-wide transition",
              active
                ? "bg-gold text-ink-950"
                : "text-ink-300 hover:bg-white/8 hover:text-cream",
            )}
          >
            <Icon className="h-4 w-4" />
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
