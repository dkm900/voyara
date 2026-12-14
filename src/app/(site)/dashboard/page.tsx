import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  Compass,
  Heart,
  MapPin,
  PackageCheck,
  Settings,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { TravelImage } from "@/components/TravelImage";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, formatINR, timeAgo } from "@/lib/utils";
import { Reveal } from "@/components/motion/Reveal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  // NOTE: layout and page render concurrently — the page must gate itself too,
  // otherwise a null session crashes the render before the layout redirect wins.
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");
  const [profile, bookings, wishlistCount, reviewCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id } }),
    prisma.booking.findMany({
      where: { userId: user.id },
      include: {
        package: {
          include: {
            images: { take: 1, orderBy: { sortOrder: "asc" } },
            destination: { select: { name: true } },
          },
        },
        travelDate: true,
        payments: { take: 1, orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.wishlist.count({ where: { userId: user.id } }),
    prisma.review.count({ where: { userId: user.id } }),
  ]);

  const now = Date.now();
  const upcoming = bookings
    .filter((b) => b.status === "CONFIRMED" && b.travelDate.date.getTime() > now)
    .sort((a, b) => a.travelDate.date.getTime() - b.travelDate.date.getTime());
  const next = upcoming[0];
  const counts = {
    total: bookings.length,
    confirmed: bookings.filter((b) => b.status === "CONFIRMED").length,
    pending: bookings.filter((b) => b.status === "PENDING").length,
    cancelled: bookings.filter((b) => b.status === "CANCELLED").length,
  };

  return (
    <div className="space-y-6">
      {/* quick stats */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon={<PackageCheck className="h-5 w-5" />} label="Bookings" value={counts.total} />
        <Stat icon={<CalendarCheck className="h-5 w-5" />} label="Upcoming" value={upcoming.length} />
        <Stat icon={<Heart className="h-5 w-5" />} label="Saved" value={wishlistCount} />
        <Stat icon={<MessageIcon />} label="Reviews" value={reviewCount} />
      </div>

      {/* next trip */}
      {next ? (
        <Reveal>
          <div className="overflow-hidden rounded-3xl border border-line/8 bg-surface shadow-card">
            <div className="relative h-48">
              <TravelImage
                src={next.package.images[0]?.url ?? "/images/hero-cinematic.jpg"}
                alt={next.package.name}
                className="absolute inset-0 h-full w-full"
                sizes="(max-width: 1024px) 100vw, 66vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5">
                <div>
                  <p className="text-[0.62rem] font-bold tracking-widest text-coral uppercase">
                    Next adventure · {formatDate(next.travelDate.date)}
                  </p>
                  <p className="display text-xl font-semibold text-paper md:text-2xl">
                    {next.package.name}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-paper/70">
                    <MapPin className="h-3.5 w-3.5 text-coral" />
                    {next.package.destination.name} · {next.reference}
                  </p>
                </div>
                <Link
                  href={`/confirmation/${next.reference}`}
                  className="rounded-full bg-coral px-5 py-2.5 text-xs font-bold text-paper transition hover:bg-coral-light"
                >
                  View details
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line/8 text-center text-sm">
              <div className="p-4">
                <p className="text-[0.6rem] font-bold tracking-widest text-muted uppercase">
                  Travellers
                </p>
                <p className="mt-1 font-bold text-paper">
                  {next.adults + next.children}
                </p>
              </div>
              <div className="p-4">
                <p className="text-[0.6rem] font-bold tracking-widest text-muted uppercase">
                  Paid
                </p>
                <p className="mt-1 font-bold text-paper">
                  {formatINR(next.totalAmount)}
                </p>
              </div>
              <div className="p-4">
                <p className="text-[0.6rem] font-bold tracking-widest text-muted uppercase">
                  Status
                </p>
                <p className="mt-1 font-bold text-success">{next.status}</p>
              </div>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="rounded-3xl border border-dashed border-line/15 bg-surface p-10 text-center">
          <Compass className="mx-auto h-10 w-10 text-coral-dark" />
          <h2 className="display mt-4 text-xl font-semibold text-paper">
            No trips on the horizon
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Your confirmed journeys will appear here with departure countdowns
            and documents.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <ButtonLink href="/explore" size="sm">
              Explore trips <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/destinations" variant="outline" size="sm">
              Browse destinations
            </ButtonLink>
          </div>
        </div>
      )}

      {/* profile + recent activity */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-line/8 bg-surface p-6">
          <p className="eyebrow mb-4 text-coral-dark">Profile</p>
          <dl className="space-y-3 text-sm">
            <Line label="Name" value={profile?.name ?? user.name} />
            <Line label="Email" value={user.email} />
            <Line label="Phone" value={profile?.phone ?? "—"} />
            <Line label="Member since" value={timeAgo(profile?.createdAt ?? new Date())} />
          </dl>
          <ButtonLink href="/dashboard/settings" variant="outline" size="sm" className="mt-5">
            <Settings className="h-4 w-4" /> Edit profile
          </ButtonLink>
        </div>

        <div className="rounded-3xl border border-line/8 bg-surface p-6">
          <p className="eyebrow mb-4 text-coral-dark">Booking summary</p>
          <div className="grid grid-cols-2 gap-3">
            <MiniStat label="Confirmed" value={counts.confirmed} tone="text-success" />
            <MiniStat label="Awaiting payment" value={counts.pending} tone="text-clay" />
            <MiniStat label="Cancelled" value={counts.cancelled} tone="text-muted" />
            <MiniStat label="Total spent (demo)" value={formatINR(bookings.filter((b) => b.paymentStatus === "SUCCESS" || b.paymentStatus === "PENDING_ON_ARRIVAL").reduce((s, b) => s + b.totalAmount, 0))} tone="text-coral-dark" />
          </div>
          <ButtonLink href="/dashboard/bookings" variant="ghost" size="sm" className="mt-5">
            Full booking history <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-3xl border border-line/8 bg-surface p-5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-coral">
        {icon}
      </span>
      <p className="display mt-3 text-2xl font-semibold text-paper">{value}</p>
      <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
        {label}
      </p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl bg-night-2 p-4">
      <p className={`text-xl font-bold ${tone}`}>{value}</p>
      <p className="mt-0.5 text-[0.62rem] font-bold tracking-widest text-muted uppercase">
        {label}
      </p>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line/6 pb-2.5">
      <dt className="text-muted">{label}</dt>
      <dd className="truncate font-semibold text-paper">{value}</dd>
    </div>
  );
}

function MessageIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
