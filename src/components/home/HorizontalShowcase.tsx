"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { TravelImage } from "@/components/TravelImage";
import { formatINR } from "@/lib/utils";
import type { PackageCard as Pkg } from "@/types";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * GSAP pinned horizontal showcase — the card rail scrubs sideways while the
 * section is pinned. Falls back to a normal scroll-snap rail on small screens
 * (and when reduced motion is requested).
 */
export function HorizontalShowcase({ packages }: { packages: Pkg[] }) {
  const root = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    const track = trackRef.current;
    if (!el || !track) return;

    const mm = gsap.matchMedia();
    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        const distance = () => track.scrollWidth - window.innerWidth + 96;
        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });
        return () => {
          tween.scrollTrigger?.kill();
          tween.kill();
          gsap.set(track, { clearProps: "transform" });
        };
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden bg-deep py-24 lg:py-0">
      <div className="lg:flex lg:h-screen lg:flex-col lg:justify-center">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 pb-10 lg:pt-24">
            <div>
              <p className="eyebrow mb-3 text-coral">Adventure & trekking</p>
              <h2 className="display max-w-xl text-[clamp(2rem,4.4vw,3.4rem)] font-semibold text-paper">
                For the days that stay with you forever.
              </h2>
            </div>
            <Link
              href="/explore?category=adventure-trekking"
              className="group inline-flex items-center gap-2 rounded-full border border-paper/30 px-5 py-3 text-sm font-semibold text-paper transition hover:border-coral hover:bg-coral hover:text-paper"
            >
              All adventure trips
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto pb-6 lg:overflow-visible lg:pb-0">
          <div
            ref={trackRef}
            className="flex w-max gap-6 px-4 will-change-transform sm:px-6 lg:px-12"
          >
            {packages.map((pkg, i) => (
              <Link
                key={pkg.slug}
                href={`/packages/${pkg.slug}`}
                className="group relative block h-[420px] w-[min(84vw,26rem)] shrink-0 overflow-hidden rounded-3xl lg:h-[440px]"
              >
                <TravelImage
                  src={pkg.image}
                  alt={pkg.name}
                  className="absolute inset-0 h-full w-full"
                  imgClassName="group-hover:scale-110"
                  sizes="26rem"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-deep/92 via-deep/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <span className="rounded-full border border-coral/50 bg-coral/15 px-3 py-1 text-[0.6rem] font-bold tracking-widest text-coral-light uppercase backdrop-blur">
                    {String(i + 1).padStart(2, "0")} · {pkg.difficulty}
                  </span>
                  <h3 className="display mt-3 text-2xl font-semibold text-paper">
                    {pkg.name}
                  </h3>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-paper/70">
                    {pkg.destinationName} · {pkg.durationDays} days · from{" "}
                    <b className="text-coral-light">{formatINR(pkg.pricePerPerson)}</b>
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-paper transition-colors group-hover:text-coral">
                    View itinerary
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <div className="mx-auto hidden w-full max-w-7xl px-8 pt-8 text-xs tracking-widest text-paper/40 uppercase lg:block">
          Scroll to travel →
        </div>
      </div>
    </section>
  );
}
