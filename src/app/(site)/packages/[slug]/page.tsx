import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  CalendarX2,
  Check,
  ChevronRight,
  Clock,
  Compass,
  MapPin,
  Star,
  Users,
  X,
  BedDouble,
  ShieldCheck,
} from "lucide-react";
import { getPackageDetail, getSimilarPackages } from "@/lib/queries";
import { prisma } from "@/lib/db";
import { PackageCard } from "@/components/cards/PackageCard";
import { TravelImage } from "@/components/TravelImage";
import { InteractiveMap } from "@/components/Map";
import { Badge, SectionHeading } from "@/components/ui/Card";
import { BookingCard } from "@/components/booking/BookingCard";
import { ReviewSection } from "@/components/reviews/ReviewSection";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { humanise } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPackageDetail(slug);
  if (!pkg) return { title: "Package not found" };
  return {
    title: `${pkg.name} — ${pkg.durationDays} days`,
    description: pkg.shortDescription,
  };
}

export default async function PackageDetailPage({ params }: Props) {
  const { slug } = await params;
  const pkg = await getPackageDetail(slug);
  if (!pkg) notFound();

  const [reviews, similar] = await Promise.all([
    prisma.review.findMany({
      where: { packageId: pkg.id, status: "APPROVED" },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
    getSimilarPackages(pkg.id, pkg.destinationId),
  ]);

  const gallery = pkg.images.length ? pkg.images : ["/images/hero-cinematic.jpg"];

  return (
    <div className="bg-night">
      {/* ---------------------------- gallery ---------------------------- */}
      <section className="bg-deep pt-24">
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-paper/60">
            <Link href="/packages" className="hover:text-coral">
              Packages
            </Link>
            <span>/</span>
            <Link href={`/destinations/${pkg.destinationSlug}`} className="hover:text-coral">
              {pkg.destinationName}
            </Link>
            <span>/</span>
            <span className="text-paper">{pkg.name}</span>
          </nav>

          <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
            <Reveal y={28} className="relative aspect-[16/9] overflow-hidden rounded-3xl lg:aspect-auto lg:h-[28rem]">
              <TravelImage
                src={gallery[0]}
                alt={pkg.name}
                priority
                className="absolute inset-0 h-full w-full"
                sizes="(max-width: 1024px) 100vw, 58vw"
              />
            </Reveal>
            <div className="hidden gap-3 lg:grid lg:grid-cols-2 lg:grid-rows-2">
              {[1, 2, 3, 4].map((i) => (
                <Reveal
                  key={i}
                  delay={0.06 * i}
                  y={24}
                  className="relative overflow-hidden rounded-3xl"
                >
                  <TravelImage
                    src={gallery[i % gallery.length]}
                    alt={`${pkg.name} — ${i + 1}`}
                    className="absolute inset-0 h-full w-full"
                    sizes="20vw"
                  />
                </Reveal>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6 py-8">
            <Reveal>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="gold">{pkg.categoryName}</Badge>
                <Badge tone="info">{humanise(pkg.difficulty)}</Badge>
                {pkg.travelStyle && <Badge tone="light">{humanise(pkg.travelStyle)}</Badge>}
                <span className="flex items-center gap-1.5 text-sm text-paper/75">
                  <Star className="h-4 w-4 text-coral" fill="currentColor" strokeWidth={0} />
                  <b>{pkg.rating.toFixed(1)}</b>
                  <span className="text-paper/50">({pkg.reviewCount})</span>
                </span>
              </div>
              <h1 className="display mt-4 max-w-3xl text-[clamp(2rem,5vw,3.6rem)] font-semibold text-paper">
                {pkg.name}
              </h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-paper/70">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-coral" />
                  {pkg.destinationName}, {pkg.destinationCountry}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-coral" />
                  {pkg.durationDays} days / {pkg.durationNights ?? pkg.durationDays - 1} nights
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-coral" />
                  {pkg.minTravellers}–{pkg.maxTravellers ?? "12"} travellers
                </span>
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------------------- content ---------------------------- */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.65fr_1fr]">
          <div className="space-y-14">
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">
                About this trip
              </h2>
              <p className="mt-4 text-base leading-relaxed text-paper-2 md:text-lg">
                {pkg.description}
              </p>
              <p className="mt-4 text-base leading-relaxed text-muted">
                {pkg.shortDescription}
              </p>
            </Reveal>

            {/* itinerary */}
            <Reveal>
              <div className="flex items-center justify-between">
                <h2 className="display text-3xl font-semibold text-paper">
                  Day-wise itinerary
                </h2>
                <span className="text-sm text-muted">{pkg.itinerary.length} days</span>
              </div>
              <Stagger className="mt-6 space-y-3" stagger={0.05}>
                {pkg.itinerary.map((d) => (
                  <StaggerItem key={d.dayNumber}>
                    <details className="group overflow-hidden rounded-2xl border border-line/8 bg-surface open:border-coral/40">
                      <summary className="flex cursor-pointer list-none items-center gap-4 p-5 [&::-webkit-details-marker]:hidden">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface text-sm font-bold text-coral transition group-open:bg-coral group-open:text-paper">
                          D{d.dayNumber}
                        </span>
                        <span className="flex-1 text-sm font-semibold text-paper md:text-base">
                          {d.title}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-90" />
                      </summary>
                      <div className="border-t border-line/6 px-5 py-4 pl-20">
                        <p className="text-sm leading-relaxed text-paper-2">
                          {d.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                          {d.meals && (
                            <span className="inline-flex items-center gap-1.5">
                              <BadgeCheck className="h-3.5 w-3.5 text-teal" /> Meals: {d.meals}
                            </span>
                          )}
                          {d.stay && (
                            <span className="inline-flex items-center gap-1.5">
                              <BedDouble className="h-3.5 w-3.5 text-teal" /> Stay: {d.stay}
                            </span>
                          )}
                        </div>
                      </div>
                    </details>
                  </StaggerItem>
                ))}
              </Stagger>
            </Reveal>

            {/* inclusions */}
            <Reveal>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-3xl border border-success/25 bg-success/6 p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold text-paper">
                    <Check className="h-5 w-5 text-success" /> What&apos;s included
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {pkg.includes.map((inc) => (
                      <li key={inc} className="flex gap-2.5 text-sm text-paper-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        {inc}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-3xl border border-danger/25 bg-danger/6 p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold text-paper">
                    <X className="h-5 w-5 text-danger" /> What&apos;s not
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {pkg.excludes.map((exc) => (
                      <li key={exc} className="flex gap-2.5 text-sm text-paper-2">
                        <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                        {exc}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>

            {/* accommodation + policy */}
            <Reveal>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-3xl bg-surface p-6 text-paper">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <BedDouble className="h-5 w-5 text-coral" /> Accommodation
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {pkg.accommodation}
                  </p>
                </div>
                <div className="rounded-3xl border border-line/10 bg-surface p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold text-paper">
                    <CalendarX2 className="h-5 w-5 text-clay" /> Cancellation policy
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {pkg.cancellationPolicy}
                  </p>
                </div>
              </div>
            </Reveal>

            {/* destination context + map */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">
                Where you&apos;ll be
              </h2>
              <div className="mt-5 grid gap-5 md:grid-cols-[1.2fr_1fr] md:items-stretch">
                <InteractiveMap
                  lat={pkg.destinationLatitude}
                  lng={pkg.destinationLongitude}
                  label={pkg.destinationName}
                  city={pkg.destinationCity}
                  className="min-h-72"
                />
                <div className="rounded-3xl border border-line/8 bg-surface p-5">
                  <Link
                    href={`/destinations/${pkg.destinationSlug}`}
                    className="group inline-flex items-center gap-2 text-sm font-bold text-coral-dark"
                  >
                    <Compass className="h-4 w-4" />
                    About {pkg.destinationName}
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <p className="mt-3 line-clamp-6 text-sm leading-relaxed text-paper-2">
                    {pkg.destinationDescription}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {pkg.destinationImages.slice(0, 2).map((img, i) => (
                      <div key={i} className="relative aspect-4/3 overflow-hidden rounded-xl">
                        <TravelImage
                          src={img}
                          alt={`${pkg.destinationName} ${i + 1}`}
                          className="absolute inset-0 h-full w-full"
                          sizes="15vw"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>

            {/* reviews */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">
                Traveller reviews
              </h2>
              <ReviewSection
                packageSlug={pkg.slug}
                reviews={reviews.map((r) => ({
                  id: r.id,
                  rating: r.rating,
                  title: r.title,
                  comment: r.comment,
                  isSample: r.isSample,
                  createdAt: r.createdAt.toISOString(),
                  author: r.user.name,
                }))}
              />
            </Reveal>
          </div>

          {/* --------------------- sticky booking card --------------------- */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <BookingCard
              pkg={{
                slug: pkg.slug,
                name: pkg.name,
                pricePerPerson: pkg.pricePerPerson,
                originalPrice: pkg.originalPrice,
                childPrice: pkg.childPrice,
                minTravellers: pkg.minTravellers,
                maxTravellers: pkg.maxTravellers,
                durationDays: pkg.durationDays,
                rating: pkg.rating,
                reviewCount: pkg.reviewCount,
                dates: pkg.dates,
              }}
            />
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-teal/25 bg-teal/8 p-4 text-xs leading-relaxed text-paper-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
              <span>
                <b>Seats are locked the moment you book.</b> Payment on this
                site is a full demo — no real money is ever charged.
              </span>
            </div>
          </aside>
        </div>
      </section>

      {/* --------------------------- similar ----------------------------- */}
      {similar.length > 0 && (
        <section className="bg-night-2 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="You may also like" title="Similar packages" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((p, i) => (
                <PackageCard key={p.id} pkg={p} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
