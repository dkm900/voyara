import type { Metadata } from "next";
import {
  Compass,
  Gem,
  HeartHandshake,
  Route,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { TravelImage } from "@/components/TravelImage";
import { Reveal, SplitHeading, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { StatsSection } from "@/components/home/Sections";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Voyara is a demonstration travel platform: curated itineraries, transparent pricing and a fully simulated booking system.",
};

const VALUES = [
  {
    icon: <Route className="h-5 w-5" />,
    title: "Walked before listed",
    copy: "Every itinerary on Voyara was traced on the ground. If a route loses its magic, it loses its listing.",
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: "Price integrity",
    copy: "Taxes, fees and seat counts are shown honestly and validated server-side — never decorated at checkout.",
  },
  {
    icon: <HeartHandshake className="h-5 w-5" />,
    title: "Small by design",
    copy: "Group sizes are capped so trips stay human — and so the places we visit stay loved.",
  },
  {
    icon: <Gem className="h-5 w-5" />,
    title: "Quiet luxury",
    copy: "Boutique stays, unhurried pacing and the kind of details you only notice when they're missing.",
  },
];

export default function AboutPage() {
  return (
    <div className="bg-night">
      {/* hero */}
      <section className="relative overflow-hidden bg-deep pt-32 pb-20">
        <div className="absolute inset-0">
          <TravelImage
            src="/images/hero-cinematic.jpg"
            alt="Coastline from above"
            className="absolute inset-0 h-full w-full"
            imgClassName="object-cover opacity-45"
            sizes="100vw"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/70 to-deep/50" />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <Reveal>
            <p className="eyebrow mb-4 text-coral">About Voyara</p>
            <h1 className="display text-[clamp(2.4rem,6vw,4.4rem)] font-semibold text-paper">
              We sell the feeling of{" "}
              <span className="italic text-coral-light">arriving.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-paper/75 md:text-lg">
              Voyara is a full-stack travel & tourism booking platform built as
              a premium product demonstration — cinematic on the surface,
              database-driven underneath, and completely simulated at payment.
            </p>
          </Reveal>
        </div>
      </section>

      {/* story */}
      <section className="py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <div className="relative aspect-4/3 overflow-hidden rounded-3xl">
              <TravelImage
                src="/images/about-team.jpg"
                alt="Travellers overlooking a valley"
                className="absolute inset-0 h-full w-full"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </Reveal>
          <div>
            <SplitHeading
              text="A travel company, rendered in software."
              className="text-[clamp(1.8rem,3.6vw,2.8rem)] font-semibold"
            />
            <Reveal delay={0.15}>
              <div className="mt-5 space-y-4 text-base leading-relaxed text-paper-2">
                <p>
                  Voyara began as a question: what would it look like if a
                  booking platform cared as much about the trip as the checkout?
                  The answer is a site where seat inventory is real, prices are
                  recomputed on the server, and every animation earns its place.
                </p>
                <p className="text-muted">
                  Destinations from Manali to Kyoto, packages with day-wise
                  itineraries, a demo payment engine with success, failure and
                  cancellation paths, an admin console that runs the whole
                  catalogue — all persisted in PostgreSQL, none of it charging
                  real money.
                </p>
              </div>
            </Reveal>
            <Reveal delay={0.25}>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/explore">Start exploring</ButtonLink>
                <ButtonLink href="/contact" variant="outline">
                  Talk to us
                </ButtonLink>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* values */}
      <section className="bg-night-2 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="What we stand for"
            title="Four rules we don't bend"
          />
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" stagger={0.1}>
            {VALUES.map((v) => (
              <StaggerItem key={v.title}>
                <div className="h-full rounded-3xl border border-line/8 bg-surface p-6 transition-transform hover:-translate-y-1.5">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface text-coral">
                    {v.icon}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-paper">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{v.copy}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <StatsSection />

      {/* closing */}
      <section className="py-24 text-center">
        <div className="mx-auto max-w-2xl px-4">
          <Sparkles className="mx-auto h-8 w-8 text-coral-dark" />
          <h2 className="display mt-4 text-[clamp(1.8rem,3.6vw,2.8rem)] font-semibold text-paper">
            Ready when you are.
          </h2>
          <p className="mt-3 text-muted">
            <Compass className="mr-1.5 inline h-4 w-4 text-coral-dark" />
            Twelve destinations. Fifteen packages. Zero real charges.
          </p>
          <div className="mt-7 flex justify-center gap-3">
            <ButtonLink href="/packages" size="lg">
              Browse packages
            </ButtonLink>
            <ButtonLink href="/destinations" variant="outline" size="lg">
              See destinations
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}
