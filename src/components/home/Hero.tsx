"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { TravelImage } from "@/components/TravelImage";
import { cn } from "@/lib/utils";
import type { DestinationCard } from "@/types";

const EASE = [0.22, 1, 0.36, 1] as const;
const INTERVAL = 6500;

type Props = { destinations: DestinationCard[] };

/**
 * Cinematic full-screen destination slideshow (reference hero):
 * crossfading imagery, oversized uppercase destination titles, an editorial
 * numbered slide rail on the right, and three feature blocks along the
 * bottom. Autoplay respects prefers-reduced-motion; manual navigation via
 * the rail. The classic search bar lives in the navbar search now.
 */
export function Hero({ destinations }: Props) {
  const slides = destinations.slice(0, 6);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;

  // Autoplay for everyone: the crossfade itself is CSS-driven (disabled by
  // prefers-reduced-motion via the global rule), so reduced-motion users get
  // instant slide changes instead of animation. Pausing previously happened
  // on hover, which made laptops (cursor resting over a full-screen hero)
  // look like the slideshow was broken — only the tab being hidden pauses.
  useEffect(() => {
    if (paused || count < 2) return;
    const timer = setTimeout(
      () => setActive((a) => (a + 1) % count),
      INTERVAL,
    );
    return () => clearTimeout(timer);
  }, [active, paused, count]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const current = slides[active];
  const features = slides.slice(0, 3);

  if (!current) return null;

  const railIdx = Array.from(
    new Set([active, (active + 1) % count, (active + 2) % count]),
  );

  return (
    <section
      className="grain relative min-h-[100svh] overflow-hidden bg-deep"
      aria-label="Featured destinations"
    >
      {/* ---------- background slides ---------- */}
      <div className="absolute inset-0">
        {slides.map((d, i) => (
          <div
            key={d.slug}
            aria-hidden={i !== active}
            className={cn(
              "absolute inset-0 transition-opacity ease-in-out duration-[1300ms]",
              i === active ? "opacity-100" : "opacity-0",
            )}
          >
            <TravelImage
              src={d.image}
              alt={`${d.name} — ${d.city}, ${d.country}`}
              priority={i === 0}
              className="absolute inset-0 h-full w-full"
              imgClassName={cn(
                "object-cover transition-transform ease-linear",
                reduced ? "" : "duration-[8000ms]",
                i === active && !reduced ? "scale-110" : "scale-100",
              )}
              sizes="100vw"
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-deep/95 via-deep/50 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-deep/95 via-transparent to-deep/70" />
      </div>

      {/* ---------- content ---------- */}
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-center px-4 pt-28 pb-44 sm:px-6 lg:px-8 lg:pb-52">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_auto]">
          <div className="max-w-3xl">
            <motion.p
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7, ease: EASE }}
              className="eyebrow mb-6 flex items-center gap-3 text-coral"
            >
              <span className="h-px w-10 bg-coral" aria-hidden />
              Premium travel, thoughtfully made
            </motion.p>

            <AnimatePresence mode="wait">
              <motion.h1
                key={current.slug}
                initial={reduced ? false : { opacity: 0, y: 34 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -22 }}
                transition={{ duration: 0.65, ease: EASE }}
                className="display-cinematic text-paper text-[clamp(2.9rem,8.6vw,7rem)]"
              >
                <span className="block font-extrabold text-paper/90">
                  Discover
                </span>
                <span className="block">
                  {current.name}
                  <span
                    aria-hidden
                    className="ml-5 inline-block h-0 w-0 border-y-[9px] border-l-[14px] border-y-transparent border-l-coral align-middle"
                  />
                </span>
              </motion.h1>
            </AnimatePresence>

            <AnimatePresence mode="wait">
              <motion.p
                key={`${current.slug}-sub`}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.55, ease: EASE, delay: 0.08 }}
                className="mt-6 max-w-xl text-xs leading-relaxed font-semibold tracking-[0.3em] text-paper/80 uppercase sm:text-sm"
              >
                {current.tagline || `${current.city}, ${current.country}`}
              </motion.p>
            </AnimatePresence>

            <motion.div
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7, duration: 0.8 }}
              className="mt-8"
            >
              <Link
                href={`/destinations/${current.slug}`}
                className="group inline-flex items-center gap-3 text-[0.68rem] font-bold tracking-[0.28em] text-coral uppercase transition-colors hover:text-coral-light"
              >
                Explore {current.name}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1.5" />
              </Link>
            </motion.div>
          </div>

          {/* ---------- numbered slide rail ---------- */}
          <div className="hidden w-72 lg:block" role="tablist" aria-label="Slides">
            {railIdx.map((i) => {
              const d = slides[i];
              const isActive = i === active;
              return (
                <button
                  key={d.slug}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActive(i)}
                  className="group block w-full cursor-pointer border-t border-white/15 py-4 text-left last:border-b focus-visible:outline-offset-4"
                >
                  <div className="flex items-baseline justify-between gap-5">
                    <span
                      className={cn(
                        "eyebrow truncate transition-colors",
                        isActive
                          ? "text-paper"
                          : "text-muted group-hover:text-paper-2",
                      )}
                    >
                      {d.name}
                    </span>
                    <span
                      className={cn(
                        "display text-2xl tabular-nums transition-colors",
                        isActive ? "text-coral" : "text-muted/70",
                      )}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  {isActive && (
                    <motion.span
                      key={`progress-${active}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: reduced ? 0 : INTERVAL / 1000,
                        ease: "linear",
                      }}
                      className="mt-3 block h-px origin-left bg-coral"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ---------- editorial feature blocks ---------- */}
      {features.length > 0 && (
        <div className="absolute inset-x-0 bottom-0 z-10 hidden lg:block">
          <div className="mx-auto max-w-7xl px-8">
            <div className="grid grid-cols-3">
              {features.map((d, i) => (
                <Link
                  key={d.slug}
                  href={`/destinations/${d.slug}`}
                  className={cn(
                    "group relative border-t border-r border-white/15 px-6 py-6 transition-colors last:border-r-0 hover:bg-white/5",
                    i === 0 && "pl-0",
                  )}
                >
                  <h3 className="text-[0.72rem] font-bold tracking-[0.22em] text-paper uppercase">
                    {d.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-snug text-paper/65">
                    {d.tagline || `${d.city} · ${d.country}`}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[0.62rem] font-bold tracking-[0.26em] text-paper/85 uppercase transition-colors group-hover:text-coral">
                    Read more
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                  </span>
                  {i === active && (
                    <motion.span
                      layoutId="hero-feature-bar"
                      className="absolute inset-x-0 -bottom-px h-0.5 bg-coral"
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------- scroll cue (small screens) ---------- */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-paper/60 lg:hidden md:flex"
      >
        <span className="text-[0.6rem] font-bold tracking-[0.3em] uppercase">
          Scroll
        </span>
        <motion.span
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
          className="grid h-9 w-6 place-items-start rounded-full border border-paper/40 p-1.5"
        >
          <span className="mx-auto h-1.5 w-1.5 rounded-full bg-coral" />
        </motion.span>
      </motion.div>
    </section>
  );
}
