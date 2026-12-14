"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, Banknote } from "lucide-react";

/**
 * Animated success header — SVG checkmark draw + springing ring,
 * with a DEMO banner. Falls back to static for reduced motion.
 */
export function ConfirmationHero({
  arrival,
  reference,
}: {
  arrival: boolean;
  reference: string;
}) {
  const reduced = useReducedMotion();

  return (
    <div className="text-center">
      <motion.div
        initial={reduced ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="relative mx-auto h-24 w-24"
      >
        <motion.span
          initial={reduced ? false : { scale: 1, opacity: 0.7 }}
          animate={{ scale: [1, 1.7], opacity: [0.55, 0] }}
          transition={{ duration: 1.4, delay: 0.35, repeat: 2 }}
          className="absolute inset-0 rounded-full bg-coral"
        />
        <span
          className={`absolute inset-0 grid place-items-center rounded-full ${arrival ? "bg-teal" : "bg-success"} shadow-[0_18px_50px_-16px_rgb(47_158_110/0.8)]`}
        >
          {arrival ? (
            <Banknote className="h-10 w-10 text-white" />
          ) : (
            <svg viewBox="0 0 48 48" className="h-12 w-12" fill="none" aria-hidden>
              <motion.path
                d="M12 25.5 20.5 34 36 15"
                stroke="white"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7, delay: 0.35, ease: "easeOut" }}
              />
            </svg>
          )}
        </span>
      </motion.div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.7 }}
      >
        <p className="eyebrow mt-6 text-coral">
          {arrival ? "Booking confirmed · pay at trip start" : "Payment complete"}
        </p>
        <h1 className="display mt-3 text-[clamp(2rem,5vw,3.4rem)] font-semibold">
          {arrival ? "Your seat is reserved." : "You're going."}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">
          Booking reference{" "}
          <b className="font-mono text-paper">{reference}</b> — we&apos;ve held your
          seats and logged everything to your dashboard.
        </p>

        <motion.div
          initial={reduced ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.85, type: "spring", stiffness: 300, damping: 22 }}
          className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-coral/50 bg-coral/12 px-6 py-3"
        >
          <Check className="h-4.5 w-4.5 text-coral" />
          <span className="text-xs font-bold tracking-[0.22em] text-coral-light uppercase">
            {arrival ? "Confirmed — cash on arrival (demo)" : "Demo payment successful"}
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
