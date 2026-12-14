import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Download,
  MapPin,
  PartyPopper,
  Users,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { loadBooking, toBookingSummary } from "@/lib/bookings";
import { ConfirmationHero } from "@/components/booking/ConfirmationHero";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, formatINR } from "@/lib/utils";
import { TravelImage } from "@/components/TravelImage";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Booking confirmed" };

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/confirmation/${reference}`)}`);

  const row = await loadBooking(reference);
  if (!row) notFound();
  if (row.userId !== user.id && user.role !== "ADMIN") redirect("/dashboard/bookings");

  const booking = toBookingSummary(row);
  const isArrival = booking.paymentStatus === "PENDING_ON_ARRIVAL";

  return (
    <div className="min-h-screen bg-deep pt-24 pb-24 text-paper">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <ConfirmationHero arrival={isArrival} reference={booking.reference} />

        <div className="mt-10 grid gap-5 md:grid-cols-[1.3fr_1fr]">
          {/* trip card */}
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-surface/5">
            <div className="relative h-44">
              <TravelImage
                src={booking.package.image}
                alt={booking.package.name}
                className="absolute inset-0 h-full w-full"
                sizes="(max-width: 768px) 100vw, 60vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="text-[0.62rem] font-bold tracking-widest text-coral uppercase">
                  {booking.reference}
                </p>
                <p className="display text-xl font-semibold">{booking.package.name}</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
              <Detail icon={<MapPin className="h-4 w-4" />} label="Destination" value={booking.package.destinationName} />
              <Detail icon={<Calendar className="h-4 w-4" />} label="Departure" value={formatDate(booking.travelDate.date)} />
              <Detail icon={<Users className="h-4 w-4" />} label="Travellers" value={`${booking.adults + booking.children} (${booking.adults}A${booking.children ? `/${booking.children}C` : ""})`} />
              <Detail icon={<PartyPopper className="h-4 w-4" />} label="Duration" value={`${booking.package.durationDays} days`} />
            </dl>
            <div className="border-t border-white/10 px-5 py-4 text-sm">
              <p className="mb-2 text-[0.62rem] font-bold tracking-widest text-muted uppercase">
                Travellers
              </p>
              <ul className="space-y-1 text-muted">
                {booking.travellers.map((t, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {t.name} <span className="text-muted">· {t.age} yrs</span>
                    </span>
                    <span className="text-xs text-muted">{t.type.toLowerCase()}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* payment card */}
          <div className="space-y-5">
            <div className="rounded-3xl border border-white/10 bg-surface/5 p-5">
              <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
                Payment (simulated)
              </p>
              <p className="display mt-2 text-3xl font-semibold text-coral-light">
                {formatINR(booking.totalAmount)}
              </p>
              <dl className="mt-4 space-y-2 text-sm">
                <Line label="Status" value={booking.paymentStatus.replace(/_/g, " ")} accent />
                {booking.payment && (
                  <>
                    <Line label="Transaction ID" value={booking.payment.transactionId} mono />
                    <Line label="Method" value={booking.payment.method.replace("_", " ")} />
                  </>
                )}
                {booking.couponCode && (
                  <Line label="Coupon" value={`${booking.couponCode} (−${formatINR(booking.discountAmount)})`} />
                )}
              </dl>
              <div className="mt-4 rounded-xl bg-clay/12 px-3.5 py-2.5 text-[0.65rem] leading-relaxed font-bold tracking-wide text-clay uppercase">
                {isArrival
                  ? "Cash on arrival — pending payment"
                  : "Demo payment successful — no real money transferred"}
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={`/api/bookings/${booking.reference}/pdf`}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-coral text-sm font-bold text-paper transition hover:bg-coral-light"
              >
                <Download className="h-4 w-4" /> Download PDF confirmation
              </a>
              <ButtonLink href="/dashboard/bookings" variant="outline-light" className="w-full">
                View in my bookings <ArrowRight className="h-4 w-4" />
              </ButtonLink>
              <ButtonLink href="/explore" variant="ghost" className="w-full text-paper/80">
                Plan another trip
              </ButtonLink>
            </div>
          </div>
        </div>

        <p className="mt-10 text-center text-xs leading-relaxed text-muted">
          A copy of this confirmation lives in your dashboard. Reminder: this
          platform runs a fully simulated payment system for demonstration —
          no real transaction took place.
        </p>
      </div>
    </div>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-coral">{icon}</span>
      <div>
        <dt className="text-[0.6rem] font-bold tracking-widest text-muted uppercase">
          {label}
        </dt>
        <dd className="font-semibold text-paper">{value}</dd>
      </div>
    </div>
  );
}

function Line({
  label,
  value,
  accent,
  mono,
}: {
  label: string;
  value: string;
  accent?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={`text-right font-semibold ${accent ? "text-success" : "text-paper"} ${mono ? "font-mono text-xs" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}
