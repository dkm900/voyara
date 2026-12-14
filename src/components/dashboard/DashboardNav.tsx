"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarRange,
  CreditCard,
  Heart,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/client";

const LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/bookings", label: "My bookings", icon: CalendarRange },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard },
  { href: "/dashboard/wishlist", label: "Wishlist", icon: Heart },
  { href: "/dashboard/reviews", label: "My reviews", icon: MessageSquareText },
  { href: "/dashboard/settings", label: "Profile", icon: Settings },
];

export function DashboardNav() {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <nav className="lg:sticky lg:top-24 lg:self-start" aria-label="Dashboard">
      <ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
        {LINKS.map((l) => {
          const active = pathname === l.href;
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition",
                  active
                    ? "bg-surface text-paper shadow-card"
                    : "text-muted hover:bg-surface hover:text-paper",
                )}
              >
                <l.icon className={cn("h-4.5 w-4.5", active && "text-coral")} />
                {l.label}
              </Link>
            </li>
          );
        })}
        <li className="shrink-0 lg:mt-4">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-danger transition hover:bg-danger/8"
          >
            <LogOut className="h-4.5 w-4.5" /> Sign out
          </button>
        </li>
      </ul>
      <div className="mt-4 hidden rounded-2xl border border-teal/25 bg-teal/8 p-4 text-xs leading-relaxed text-paper-2 lg:block">
        <ShieldCheck className="mb-1.5 h-4 w-4 text-teal" />
        Your bookings and payments are private to your account and protected
        server-side.
      </div>
    </nav>
  );
}
