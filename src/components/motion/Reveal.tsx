"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Scroll-triggered pull-up reveal.
 * Content rises from below with a soft fade as it enters the viewport.
 */
export function Reveal({
  children,
  delay = 0,
  y = 44,
  duration = 0.85,
  once = true,
  className,
  amount = 0.25,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  duration?: number;
  once?: boolean;
  className?: string;
  amount?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Wrapper whose children stagger upward in sequence. */
export function Stagger({
  children,
  className,
  delay = 0,
  stagger = 0.09,
  y = 40,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  stagger?: number;
  y?: number;
}) {
  const reduced = useReducedMotion();
  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: stagger, delayChildren: delay } },
  };
  const item: Variants = {
    hidden: reduced ? {} : { opacity: 0, y },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.75, ease: EASE },
    },
  };
  return (
    <motion.div
      className={className}
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
    >
      <StaggerContext.Provider value={item}>{children}</StaggerContext.Provider>
    </motion.div>
  );
}

import { createContext, useContext } from "react";
const StaggerContext = createContext<Variants>({
  hidden: {},
  show: {},
});

/** Child of <Stagger> — animates with the shared variant. */
export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const variants = useContext(StaggerContext);
  return (
    <motion.div className={className} variants={variants}>
      {children}
    </motion.div>
  );
}

/** Word-by-word editorial heading reveal. */
export function SplitHeading({
  text,
  className,
  as: Tag = "h2",
  delay = 0,
  tone = "light",
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
  delay?: number;
  tone?: "light" | "dark";
}) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  const MotionTag = motion[Tag] as typeof motion.h2;
  return (
    <MotionTag
      className={cn(
        "display",
        tone === "light" ? "text-paper" : "text-paper",
        className,
      )}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
      variants={{ show: { transition: { staggerChildren: 0.055, delayChildren: delay } } }}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline">
        {words.map((w, i) => (
          <span key={i} className="inline-block overflow-hidden align-bottom">
            <motion.span
              className="inline-block"
              variants={{
                hidden: reduced ? {} : { y: "110%", opacity: 0 },
                show: { y: 0, opacity: 1, transition: { duration: 0.8, ease: EASE } },
              }}
            >
              {w}
              {i < words.length - 1 ? "\u00A0" : ""}
            </motion.span>
          </span>
        ))}
      </span>
    </MotionTag>
  );
}
