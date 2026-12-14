import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Star,
  Utensils,
  Languages,
  Wallet,
  Plane,
  Train,
  Bus,
} from "lucide-react";
import { getDestinationDetail, getSimilarDestinations, packageToCard } from "@/lib/queries";
import { prisma } from "@/lib/db";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { PackageCard } from "@/components/cards/PackageCard";
import { TravelImage } from "@/components/TravelImage";
import { InteractiveMap } from "@/components/Map";
import { Badge, SectionHeading } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { DestinationWishlist } from "@/components/cards/DestinationWishlist";
import { ReviewSection } from "@/components/reviews/ReviewSection";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const dest = await getDestinationDetail(slug);
  if (!dest) return { title: "Destination not found" };
  return {
    title: `${dest.name}, ${dest.country}`,
    description: dest.tagline ?? dest.description.slice(0, 150),
  };
}

export default async function DestinationDetailPage({ params }: Props) {
  const { slug } = await params;
  const destination = await getDestinationDetail(slug);
  if (!destination) notFound();

  const [packages, similar, reviews] = await Promise.all([
    prisma.tourPackage.findMany({
      where: { published: true, destinationId: destination.id },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        destination: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
        category: true,
      },
      orderBy: [{ featured: "desc" }, { rating: "desc" }],
    }),
    getSimilarDestinations(destination.id, destination.type),
    prisma.review.findMany({
      where: { destId: destination.id, status: "APPROVED" },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  const gallery = destination.images.length
    ? destination.images
    : ["/images/hero-cinematic.jpg"];

  const infoCards = [
    {
      icon: <CalendarDays className="h-5 w-5" />,
      title: "Best time to visit",
      body: destination.bestTimeToVisit,
    },
    {
      icon: <Plane className="h-5 w-5" />,
      title: "How to reach",
      body: destination.travelInfo.howToReach,
    },
    {
      icon: <Languages className="h-5 w-5" />,
      title: "Language & currency",
      body: `${destination.travelInfo.language} · ${destination.travelInfo.currency}`,
    },
    {
      icon: <Bus className="h-5 w-5" />,
      title: "Local transport",
      body: destination.travelInfo.localTransport,
    },
  ];

  return (
    <div className="bg-night">
      {/* ------------------------------- gallery ------------------------------ */}
      <section className="relative bg-deep pt-24">
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs text-paper/60">
            <Link href="/destinations" className="hover:text-coral">
              Destinations
            </Link>
            <span>/</span>
            <span className="text-paper">{destination.name}</span>
          </nav>

          <div className="grid gap-3 lg:grid-cols-[1.7fr_1fr]">
            <Reveal y={30} className="relative aspect-[16/10] overflow-hidden rounded-3xl lg:aspect-auto lg:h-[30rem]">
              <TravelImage
                src={gallery[0]}
                alt={destination.name}
                priority
                className="absolute inset-0 h-full w-full"
                imgClassName="hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            </Reveal>
            <div className="hidden gap-3 lg:grid lg:grid-rows-2">
              {[1, 2].map((i) => (
                <Reveal
                  key={i}
                  delay={0.1 * i}
                  y={30}
                  className="relative overflow-hidden rounded-3xl"
                >
                  <TravelImage
                    src={gallery[i % gallery.length]}
                    alt={`${destination.name} view ${i + 1}`}
                    className="absolute inset-0 h-full w-full"
                    sizes="30vw"
                  />
                </Reveal>
              ))}
            </div>
          </div>

          {/* title bar */}
          <div className="flex flex-wrap items-end justify-between gap-6 py-8">
            <Reveal>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="gold">{destination.type.replace("_", " ")}</Badge>
                <span className="flex items-center gap-1.5 text-sm text-paper/75">
                  <MapPin className="h-4 w-4 text-coral" />
                  {destination.city}, {destination.state}, {destination.country}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-paper/75">
                  <Star className="h-4 w-4 text-coral" fill="currentColor" strokeWidth={0} />
                  <b>{destination.rating.toFixed(1)}</b>
                  <span className="text-paper/50">({destination.reviewCount} reviews)</span>
                </span>
              </div>
              <h1 className="display mt-4 text-[clamp(2.4rem,6vw,4.5rem)] font-semibold text-paper">
                {destination.name}
              </h1>
              {destination.tagline && (
                <p className="mt-2 text-lg italic text-coral-light">{destination.tagline}</p>
              )}
            </Reveal>

            <Reveal delay={0.15} className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[0.62rem] font-bold tracking-widest text-paper/55 uppercase">
                  Trips from
                </p>
                <p className="text-2xl font-bold text-coral-light">
                  {formatINR(destination.priceFrom)}
                </p>
              </div>
              <DestinationWishlist slug={destination.slug} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ------------------------------- content ----------------------------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-14">
            {/* overview */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">Overview</h2>
              <p className="mt-4 text-base leading-relaxed text-paper-2 md:text-lg">
                {destination.overview}
              </p>
              <p className="mt-4 text-base leading-relaxed text-muted">
                {destination.description}
              </p>
            </Reveal>

            {/* things to do */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">Things to do</h2>
              <Stagger className="mt-6 grid gap-3 sm:grid-cols-2" stagger={0.07}>
                {destination.thingsToDo.map((t) => (
                  <StaggerItem key={t}>
                    <div className="flex items-start gap-3 rounded-2xl border border-line/8 bg-surface p-4">
                      <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-success" />
                      <span className="text-sm leading-snug text-paper-2">{t}</span>
                    </div>
                  </StaggerItem>
                ))}
              </Stagger>
            </Reveal>

            {/* attractions */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">
                Popular attractions
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {destination.attractions.map((a, i) => (
                  <div
                    key={a.name}
                    className="group relative overflow-hidden rounded-2xl bg-surface p-5 text-paper transition-transform hover:-translate-y-1"
                  >
                    <span className="display text-3xl font-semibold text-coral/40">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-2 text-base font-semibold">{a.name}</h3>
                    {a.note && (
                      <p className="mt-1 text-sm text-muted">{a.note}</p>
                    )}
                  </div>
                ))}
              </div>
            </Reveal>

            {/* map + travel info */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">Getting around</h2>
              <div className="mt-6 overflow-hidden rounded-3xl border border-line/8 bg-surface">
                <InteractiveMap
                  lat={destination.latitude}
                  lng={destination.longitude}
                  label={destination.name}
                  city={destination.city}
                  className="p-3"
                />
                <div className="grid gap-4 p-5 sm:grid-cols-2">
                  <InfoRow
                    icon={<Plane className="h-4 w-4" />}
                    label="Nearest airport"
                    value={destination.travelInfo.airport || "—"}
                  />
                  <InfoRow
                    icon={<Train className="h-4 w-4" />}
                    label="Nearest railway"
                    value={destination.travelInfo.railway || "—"}
                  />
                  <InfoRow
                    icon={<Utensils className="h-4 w-4" />}
                    label="Local food"
                    value={destination.travelInfo.currency}
                  />
                  <InfoRow
                    icon={<Wallet className="h-4 w-4" />}
                    label="Typical daily budget"
                    value={`From ${formatINR(destination.priceFrom / 4)} / day`}
                  />
                </div>
              </div>
            </Reveal>

            {/* reviews */}
            <Reveal>
              <h2 className="display text-3xl font-semibold text-paper">
                Traveller reviews
              </h2>
              <ReviewSection
                destinationSlug={destination.slug}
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

          {/* side info */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-line/8 bg-surface p-6 shadow-card">
              <p className="eyebrow mb-4 text-coral-dark">Plan your visit</p>
              <div className="space-y-4">
                {infoCards.map((c) => (
                  <div key={c.title} className="flex gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-night-2 text-coral-dark">
                      {c.icon}
                    </span>
                    <div>
                      <p className="text-[0.65rem] font-bold tracking-widest text-muted uppercase">
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-sm leading-snug text-paper-2">{c.body}</p>
                    </div>
                  </div>
                ))}
              </div>
              <ButtonLink href={`/explore?destination=${destination.slug}`} className="mt-6 w-full">
                <Compass className="h-4 w-4" /> See trips here
              </ButtonLink>
            </div>

            <div className="rounded-3xl bg-surface p-6 text-paper">
              <p className="text-sm leading-relaxed text-muted">
                Need a custom itinerary? Our trip designers can reshape any of
                these packages around your dates.
              </p>
              <ButtonLink href="/contact" variant="gold" size="sm" className="mt-4">
                Talk to a designer
              </ButtonLink>
            </div>
          </aside>
        </div>
      </section>

      {/* ---------------------------- packages ------------------------------- */}
      {packages.length > 0 && (
        <section className="bg-night-2 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Trips to this destination"
              title={`Explore ${destination.name} packages`}
              align="left"
            />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((p, i) => (
                <PackageCard key={p.id} pkg={packageToCard(p as never)} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------------------- similar ------------------------------- */}
      {similar.length > 0 && (
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Keep exploring" title="Similar destinations" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((d, i) => (
                <DestinationCard key={d.id} dest={d} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="flex items-center justify-center gap-2 pb-16 text-sm text-muted">
        <Clock className="h-4 w-4 text-coral-dark" />
        Page updated {new Date(destination.updatedAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-coral-dark">{icon}</span>
      <div>
        <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
          {label}
        </p>
        <p className="text-sm text-paper-2">{value}</p>
      </div>
    </div>
  );
}
