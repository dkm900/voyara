"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  HeartHandshake,
  HeadphonesIcon,
  Mountain,
  ShieldCheck,
  Sparkles,
  Umbrella,
  Landmark,
  Users,
  Heart,
  PawPrint,
  Star,
  Quote,
  Route,
  CalendarCheck,
  Wallet,
} from "lucide-react";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { PackageCard } from "@/components/cards/PackageCard";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Counter } from "@/components/motion/Effects";
import { Badge, SectionHeading } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { TravelImage } from "@/components/TravelImage";
import type { DestinationCard as Dest, PackageCard as Pkg } from "@/types";

/* ------------------------- 1. popular destinations -------------------- */

export function DestinationsSection({ destinations }: { destinations: Dest[] }) {
  const four = destinations.slice(0, 4);
  return (
    <section className="bg-night py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* centered editorial header — reference: TOP JOURNEYS */}
        <div className="text-center">
          <Reveal>
            <p className="serif text-sm text-paper-2 italic md:text-base">
              Create meaningful memories
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h2 className="display-cinematic mt-3 text-paper text-[clamp(2rem,5vw,3.6rem)]">
              Top travel journeys
            </h2>
          </Reveal>
          <Reveal delay={0.2}>
            <span
              aria-hidden
              className="mx-auto mt-7 block h-0.5 w-24 bg-coral"
            />
          </Reveal>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {four.map((d, i) => (
            <DestinationCard key={d.slug} dest={d} index={i} />
          ))}
        </div>

        <Reveal delay={0.15} className="mt-12 text-center">
          <ButtonLink href="/destinations" variant="outline" size="md">
            All destinations <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------- 2. trending packages --------------------- */

export function PackagesSection({ packages }: { packages: Pkg[] }) {
  return (
    <section className="relative overflow-hidden bg-night-2 py-24 md:py-32">
      <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-coral/10 blur-3xl" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Trending now"
          title={
            <>
              Journeys people can’t stop{" "}
              <span className="italic text-coral-dark">talking about</span>
            </>
          }
          description="Small groups, honest pricing and itineraries that actually leave room to breathe."
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((p, i) => (
            <PackageCard key={p.slug} pkg={p} index={i} />
          ))}
        </div>

        <Reveal className="mt-12 text-center">
          <ButtonLink href="/packages" variant="dark" size="lg">
            Browse all packages <ArrowRight className="h-4 w-4" />
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------- 3. categories --------------------------- */

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  mountain: <Mountain className="h-6 w-6" />,
  umbrella: <Umbrella className="h-6 w-6" />,
  landmark: <Landmark className="h-6 w-6" />,
  users: <Users className="h-6 w-6" />,
  heart: <Heart className="h-6 w-6" />,
  "paw-print": <PawPrint className="h-6 w-6" />,
  sparkles: <Sparkles className="h-6 w-6" />,
};

export function CategoriesSection({
  categories,
}: {
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    icon?: string | null;
    count: number;
  }>;
}) {
  return (
    <section className="bg-night py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Explore by category"
          title="Travel, your way"
          description="Seven ways to see the world — pick a mood and we'll do the rest."
        />
        <Stagger className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
          {categories.map((c) => (
            <StaggerItem key={c.id}>
              <Link
                href={`/explore?category=${c.slug}`}
                className="group flex h-full flex-col items-center gap-3 rounded-3xl border border-line/8 bg-surface px-4 py-7 text-center transition-all duration-300 hover:-translate-y-2 hover:border-coral/50 hover:shadow-card"
              >
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-surface text-coral transition-all duration-300 group-hover:rotate-6 group-hover:bg-coral group-hover:text-paper">
                  {CATEGORY_ICONS[c.icon ?? ""] ?? <Compass className="h-6 w-6" />}
                </span>
                <span className="text-sm leading-tight font-semibold text-paper">
                  {c.name}
                </span>
                <span className="text-[0.65rem] font-bold tracking-widest text-muted uppercase">
                  {c.count} trips
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------ 4. travel styles --------------------------- */

const STYLES = [
  {
    slug: "SOLO",
    title: "Solo, but never alone",
    copy: "Small groups of like-minded travellers, single rooms without the penalty.",
    image: "/images/pkg-trek.jpg",
    href: "/explore?travelStyle=SOLO",
  },
  {
    slug: "FAMILY",
    title: "Family holidays",
    copy: "Kid-paced days, connecting rooms and every detail handled.",
    image: "/images/dest-kerala.jpg",
    href: "/explore?travelStyle=FAMILY",
  },
  {
    slug: "FRIENDS",
    title: "Friends & squads",
    copy: "Multi-bed rooms, group activities and stories you'll retell for years.",
    image: "/images/dest-thailand.jpg",
    href: "/explore?travelStyle=FRIENDS",
  },
];

export function TravelStylesSection() {
  return (
    <section className="bg-night-2 py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Ways to travel"
          title="Who are you going with?"
        />
        <div className="grid gap-6 md:grid-cols-3">
          {STYLES.map((s, i) => (
            <Reveal key={s.slug} delay={i * 0.12}>
              <Link
                href={s.href}
                className="group relative block h-[400px] overflow-hidden rounded-3xl shadow-card"
              >
                <TravelImage
                  src={s.image}
                  alt={s.title}
                  className="absolute inset-0 h-full w-full"
                  imgClassName="group-hover:scale-110"
                  sizes="(max-width: 768px) 92vw, 32vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <Badge tone="gold" className="mb-3">
                    {s.slug}
                  </Badge>
                  <h3 className="display text-2xl font-semibold text-paper">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-paper/75">{s.copy}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-coral-light">
                    Explore <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------ 5. why choose us --------------------------- */

const WHY = [
  {
    icon: <BadgeCheck className="h-6 w-6" />,
    title: "Curated, never catalogue",
    copy: "Every itinerary is walked by our team before it goes live. If it isn't good enough for us, it isn't listed.",
  },
  {
    icon: <Wallet className="h-6 w-6" />,
    title: "Honest, all-in pricing",
    copy: "What you see is what you pay — taxes and fees shown upfront, with working promo codes.",
  },
  {
    icon: <ShieldCheck className="h-6 w-6" />,
    title: "Seat-locked bookings",
    copy: "Inventory is checked and held the moment you book — no overselling, no day-of surprises.",
  },
  {
    icon: <HeadphonesIcon className="h-6 w-6" />,
    title: "Humans on standby",
    copy: "Real trip coordinators on WhatsApp from planning through your last night away.",
  },
];

export function WhyUsSection() {
  return (
    <section className="relative overflow-hidden bg-surface py-24 md:py-32">
      <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-coral/10 blur-3xl" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div>
            <Reveal>
              <p className="eyebrow mb-4 text-coral">Why Voyara</p>
              <h2 className="display text-[clamp(2rem,4vw,3.2rem)] font-semibold text-paper">
                Built like a travel company,{" "}
                <span className="italic text-coral-light">not a listing site.</span>
              </h2>
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
                We obsessed over the boring parts — seat inventory, price
                integrity, cancellation clarity — so your part is just showing
                up.
              </p>
              <div className="mt-8 flex items-center gap-4">
                <Route className="h-10 w-10 text-coral" />
                <p className="text-sm leading-snug text-paper/80">
                  <b className="text-paper">1,240+ demo bookings</b> processed
                  through this platform — every one of them simulated.
                </p>
              </div>
            </Reveal>
          </div>

          <Stagger className="grid gap-4 sm:grid-cols-2" stagger={0.1}>
            {WHY.map((w) => (
              <StaggerItem key={w.title}>
                <div className="h-full rounded-3xl border border-white/10 bg-surface/5 p-6 backdrop-blur transition-colors hover:border-coral/40">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-coral/15 text-coral">
                    {w.icon}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-paper">{w.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{w.copy}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

/* ------------------------ 6. testimonials ---------------------------- */

export function TestimonialsSection({
  reviews,
}: {
  reviews: Array<{
    id: string;
    rating: number;
    title?: string | null;
    comment: string;
    author: string;
    isSample: boolean;
    target: string;
  }>;
}) {
  return (
    <section className="bg-night py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Traveller stories"
          title="Words from the road"
          description="Sample reviews seeded for this demo — real travellers can post their own after a trip."
        />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r, i) => (
            <Reveal key={r.id} delay={i * 0.08}>
              <figure className="flex h-full flex-col rounded-3xl border border-line/8 bg-surface p-6 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={
                          s <= r.rating ? "h-4 w-4 text-coral" : "h-4 w-4 text-sand-dark"
                        }
                        fill="currentColor"
                        strokeWidth={0}
                      />
                    ))}
                  </div>
                  {r.isSample && (
                    <span className="rounded-full bg-night-2 px-2.5 py-1 text-[0.6rem] font-bold tracking-wider text-muted uppercase">
                      Sample
                    </span>
                  )}
                </div>
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-paper-2">
                  <Quote className="mb-2 h-5 w-5 text-coral/60" />
                  {r.title && (
                    <b className="mb-1 block font-semibold text-paper">{r.title}</b>
                  )}
                  {r.comment}
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-line/8 pt-4">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-surface text-xs font-bold text-coral">
                    {r.author.charAt(0)}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-paper">
                      {r.author}
                    </span>
                    <span className="block text-xs text-muted">{r.target}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------ 7. animated stats -------------------------- */

const STATS = [
  { value: 12, suffix: "+", label: "Destinations mapped", icon: <Compass className="h-5 w-5" /> },
  { value: 15, suffix: "+", label: "Curated packages", icon: <CalendarCheck className="h-5 w-5" /> },
  { value: 1240, suffix: "+", label: "Demo bookings", icon: <HeartHandshake className="h-5 w-5" /> },
  { value: 4.8, suffix: "/5", decimals: 1, label: "Average rating", icon: <Star className="h-5 w-5" /> },
];

export function StatsSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-deep via-surface to-surface-2 py-20">
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -left-20 top-0 h-64 w-64 rounded-full bg-coral/20 blur-3xl" />
        <div className="absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-teal/20 blur-3xl" />
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.1} className="text-center">
            <span className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-full bg-surface/8 text-coral">
              {s.icon}
            </span>
            <p className="display text-[clamp(2.2rem,4vw,3.4rem)] font-semibold text-paper">
              <Counter
                to={s.value}
                suffix={s.suffix}
                decimals={"decimals" in s ? (s.decimals as number) : 0}
              />
            </p>
            <p className="mt-1 text-xs font-semibold tracking-widest text-muted uppercase">
              {s.label}
            </p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}


/* ------------------------ contact CTA band ---------------------------- */

export function ContactBand() {
  return (
    <section className="border-t border-line bg-night-2 py-20 md:py-24">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <Reveal>
          <p className="eyebrow text-coral">Plan your escape</p>
          <h2 className="display-cinematic mx-auto mt-4 max-w-2xl text-paper text-[clamp(1.9rem,4vw,3.2rem)]">
            Where to next?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-paper-2 md:text-base">
            Tell us how you travel and we&apos;ll shape the rest — real trip
            coordinators, honest pricing, a fully simulated checkout.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/contact" variant="gold" size="md">
              Talk to us <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <ButtonLink href="/explore" variant="outline" size="md">
              Explore all trips
            </ButtonLink>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
