import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { loadBooking, toBookingSummary } from "@/lib/bookings";
import { CheckoutPanel } from "@/components/booking/CheckoutPanel";
import { TravelImage } from "@/components/TravelImage";
import { formatDate, formatINR } from "@/lib/utils";
import Link from "next/link";
import { ChevronLeft, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/checkout/${reference}`)}`);

  const row = await loadBooking(reference);
  if (!row) notFound();
  if (row.userId !== user.id) redirect("/dashboard/bookings");

  const booking = toBookingSummary(row);
  if (booking.status === "CONFIRMED") {
    redirect(`/confirmation/${reference}`);
  }

  return (
    <div className="min-h-screen bg-night pt-28 pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Link
          href={`/packages/${booking.package.slug}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-paper"
        >
          <ChevronLeft className="h-4 w-4" /> Back to package
        </Link>

        <div className="mb-8">
          <p className="eyebrow mb-2 text-coral-dark">Secure demo checkout</p>
          <h1 className="display text-[clamp(2rem,4.5vw,3.2rem)] font-semibold text-paper">
            Almost there.
          </h1>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          {/* booking summary */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="overflow-hidden rounded-3xl border border-line/8 bg-surface shadow-card">
              <div className="relative h-40">
                <TravelImage
                  src={booking.package.image}
                  alt={booking.package.name}
                  className="absolute inset-0 h-full w-full"
                  sizes="(max-width: 1024px) 100vw, 45vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-deep/85 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <p className="text-[0.62rem] font-bold tracking-widest text-coral uppercase">
                    Booking {booking.reference}
                  </p>
                  <p className="display text-lg font-semibold text-paper">
                    {booking.package.name}
                  </p>
                </div>
              </div>
              <dl className="space-y-3 p-5 text-sm">
                <Row label="Destination" value={booking.package.destinationName} />
                <Row label="Departure" value={formatDate(booking.travelDate.date)} />
                <Row
                  label="Travellers"
                  value={`${booking.adults} adult${booking.adults > 1 ? "s" : ""}${booking.children ? `, ${booking.children} child` : ""}`}
                />
                <Row label="Duration" value={`${booking.package.durationDays} days`} />
                {booking.specialRequests && (
                  <Row label="Requests" value={booking.specialRequests} />
                )}
              </dl>
            </div>

            <div className="rounded-3xl bg-surface p-5 text-sm text-paper">
              <div className="flex items-center justify-between">
                <span className="text-muted">Base price</span>
                <span className="font-semibold">{formatINR(booking.basePrice)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-muted">Taxes & fees</span>
                <span className="font-semibold">{formatINR(booking.taxAmount)}</span>
              </div>
              {booking.discountAmount > 0 && (
                <div className="mt-2 flex items-center justify-between text-success">
                  <span>Discount {booking.couponCode ? `(${booking.couponCode})` : ""}</span>
                  <span className="font-semibold">− {formatINR(booking.discountAmount)}</span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-white/12 pt-3">
                <span className="font-bold">Total payable</span>
                <span className="display text-2xl font-semibold text-coral-light">
                  {formatINR(booking.totalAmount)}
                </span>
              </div>
            </div>

            <p className="flex items-start gap-2.5 rounded-2xl border border-teal/25 bg-teal/8 p-4 text-xs leading-relaxed text-paper-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
              This checkout is <b>100% simulated</b>. Do not enter real card,
              UPI or net-banking credentials — none are accepted or stored.
            </p>
          </aside>

          {/* payment panel */}
          <CheckoutPanel booking={booking} />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold text-paper">{value}</dd>
    </div>
  );
}
