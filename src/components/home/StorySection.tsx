"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Pause, Play, X } from "lucide-react";
import { TravelImage } from "@/components/TravelImage";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";
import type { DestinationCard } from "@/types";

const EASE = [0.22, 1, 0.36, 1] as const;

type Props = { destinations: DestinationCard[] };

/**
 * Cinematic storytelling section — "Journey beyond the ordinary".
 * Starry backdrop, oversized editorial headline, a functioning showreel
 * modal (auto-advancing destination montage with play/pause + close), and
 * two offset photography panels.
 */
export function StorySection({ destinations }: Props) {
  const reduced = useReducedMotion();
  const [reelOpen, setReelOpen] = useState(false);
  const reel = destinations.slice(0, 6);

  useEffect(() => {
    if (!reelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReelOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [reelOpen]);

  return (
    <section className="relative overflow-hidden bg-deep">
      {/* backdrop */}
      <div className="absolute inset-0">
        <TravelImage
          src="/images/story-night.jpg"
          alt="Milky Way over mountain silhouettes"
          className="absolute inset-0 h-full w-full"
          imgClassName="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-deep/95 via-deep/70 to-deep/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep via-transparent to-deep/60" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-32 lg:px-8">
        <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-end">
          {/* copy */}
          <div>
            <Reveal>
              <h2 className="display-cinematic text-paper text-[clamp(2.2rem,5.6vw,4.4rem)]">
                Journey beyond
                <br />
                the ordinary
              </h2>
            </Reveal>

            <Reveal delay={0.15}>
              <div className="mt-8">
                <button
                  onClick={() => setReelOpen(true)}
                  className="group inline-flex items-center gap-4 text-paper"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-paper/40 transition-all duration-300 group-hover:border-coral group-hover:bg-coral group-hover:text-deep">
                    <Play className="h-4 w-4 translate-x-px fill-current" />
                  </span>
                  <span className="text-[0.68rem] font-bold tracking-[0.26em] uppercase transition-colors group-hover:text-coral">
                    Watch the showreel
                  </span>
                </button>
              </div>
            </Reveal>

            <Reveal delay={0.25}>
              <p className="mt-10 max-w-md text-sm leading-relaxed text-paper/75 md:text-base">
                Voyara crafts small-group departures across India and beyond —
                Himalayan passes, backwater dawns, neon city nights. Every
                itinerary is walked before it goes live, every seat is real,
                and every story is yours to keep.
              </p>
            </Reveal>

            <Reveal delay={0.35}>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/packages" variant="outline" size="md">
                  Browse journeys <ArrowRight className="h-4 w-4" />
                </ButtonLink>
                <ButtonLink href="/about" variant="ghost" size="md">
                  Our story
                </ButtonLink>
              </div>
            </Reveal>
          </div>

          {/* offset photography panels */}
          <div className="relative hidden min-h-[26rem] lg:block">
            <Reveal className="absolute right-24 top-0 w-[58%]">
              <div className="overflow-hidden border border-white/15 shadow-luxe">
                <TravelImage
                  src="/images/gallery-mountain.jpg"
                  alt="Alpine ridge at dusk"
                  className="block aspect-[4/3] w-full"
                  imgClassName="object-cover"
                  sizes="30vw"
                />
              </div>
            </Reveal>
            <Reveal
              delay={0.2}
              className="absolute right-0 bottom-0 w-[62%]"
            >
              <div className="overflow-hidden border border-white/15 shadow-luxe">
                <TravelImage
                  src="/images/gallery-coast.jpg"
                  alt="Coastal road along the sea"
                  className="block aspect-[4/3] w-full"
                  imgClassName="object-cover"
                  sizes="30vw"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </div>

      {/* showreel modal — real, functioning image montage player */}
      <AnimatePresence>
        {reelOpen && (
          <Showreel
            slides={reel}
            reduced={!!reduced}
            onClose={() => setReelOpen(false)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

/* --------------------------- showreel player --------------------------- */

function Showreel({
  slides,
  reduced,
  onClose,
}: {
  slides: DestinationCard[];
  reduced: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const count = slides.length;
  const current = slides[index];

  useEffect(() => {
    if (!playing || reduced || count < 2) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), 3200);
    return () => clearTimeout(t);
  }, [index, playing, reduced, count]);

  if (!current) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      role="dialog"
      aria-modal="true"
      aria-label="Voyara showreel"
      className="fixed inset-0 z-100 grid place-items-center bg-deep/92 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={reduced ? false : { scale: 0.96, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        exit={reduced ? undefined : { scale: 0.97, y: 10 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="relative w-full max-w-4xl overflow-hidden border border-white/15 bg-deep shadow-luxe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={current.slug}
              initial={{ opacity: 0, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: EASE }}
              className="absolute inset-0"
            >
              <TravelImage
                src={current.image}
                alt={current.name}
                className="absolute inset-0 h-full w-full"
                imgClassName="object-cover"
                sizes="(max-width: 896px) 92vw, 64rem"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                <p className="eyebrow text-coral">
                  {String(index + 1).padStart(2, "0")} /{" "}
                  {String(count).padStart(2, "0")}
                </p>
                <h3 className="display-cinematic mt-2 text-paper text-[clamp(1.6rem,4vw,2.8rem)]">
                  {current.name}
                </h3>
                <p className="mt-1 text-xs font-semibold tracking-[0.25em] text-paper/75 uppercase">
                  {current.tagline || `${current.city}, ${current.country}`}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* controls */}
        <div className="flex items-center justify-between gap-4 border-t border-white/12 px-4 py-3">
          <div className="flex flex-1 gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.slug}
                onClick={() => setIndex(i)}
                aria-label={`Go to ${s.name}`}
                className={cn(
                  "h-0.5 flex-1 transition-colors",
                  i === index ? "bg-coral" : "bg-white/20 hover:bg-white/40",
                )}
              />
            ))}
          </div>
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause showreel" : "Play showreel"}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/25 text-paper transition hover:border-coral hover:text-coral"
          >
            {playing ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 translate-x-px fill-current" />
            )}
          </button>
          <Link
            href={`/destinations/${current.slug}`}
            onClick={onClose}
            className="hidden text-[0.62rem] font-bold tracking-[0.22em] text-coral uppercase hover:text-coral-light sm:block"
          >
            Open destination
          </Link>
          <button
            onClick={onClose}
            aria-label="Close showreel"
            className="grid h-9 w-9 place-items-center rounded-full border border-white/25 text-paper transition hover:border-coral hover:text-coral"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
