"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { Compass, Send, CheckCircle2, MapPin, Phone, Mail } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { href: "/explore", label: "All trips" },
      { href: "/destinations", label: "Destinations" },
      { href: "/packages", label: "Tour packages" },
      { href: "/explore?category=adventure-trekking", label: "Adventure" },
      { href: "/explore?type=BEACH", label: "Beach escapes" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About Voyara" },
      { href: "/contact", label: "Contact us" },
      { href: "/dashboard", label: "My dashboard" },
      { href: "/dashboard/wishlist", label: "Wishlist" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/contact", label: "Help centre" },
      { href: "/packages", label: "Cancellation policy" },
      { href: "/about", label: "Why book with us" },
    ],
  },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await api.post("/api/newsletter", { email });
      setDone(true);
      setEmail("");
      toast.success("You're on the list!", "Fresh itineraries will land in your inbox.");
    } catch (err) {
      toast.error("Couldn't subscribe", errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="relative overflow-hidden bg-deep text-paper">
      {/* decorative glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[46rem] -translate-x-1/2 rounded-full bg-coral/12 blur-3xl" />

      <div className="mx-auto max-w-7xl px-4 pt-20 pb-10 sm:px-6 lg:px-8">
        {/* newsletter band */}
        <div className="mb-16 grid items-center gap-8 rounded-3xl border border-white/10 bg-surface/5 p-8 md:grid-cols-2 md:p-10">
          <div>
            <p className="eyebrow mb-3 text-coral">Newsletter</p>
            <h3 className="display display-cinematic text-[clamp(1.6rem,3vw,2.4rem)]">
              Postcards from the edge of the map.
            </h3>
            <p className="mt-2 text-sm text-muted">
              One thoughtful email a month — new routes, seasonal windows and
              member-only demo fares.
            </p>
          </div>
          <form onSubmit={subscribe} className="w-full">
            {done ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 rounded-full bg-success/15 px-5 py-4 text-sm font-semibold text-paper"
              >
                <CheckCircle2 className="h-5 w-5 text-success" />
                Subscribed — welcome aboard.
              </motion.div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row">
                <label htmlFor="footer-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="footer-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-12 flex-1 rounded-full border border-white/15 bg-surface/8 px-5 text-sm text-paper outline-none transition placeholder:text-muted focus:border-coral focus:ring-4 focus:ring-coral/15"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-coral px-6 text-sm font-semibold text-paper transition hover:bg-coral-light disabled:opacity-60"
                >
                  {busy ? "Joining…" : "Subscribe"}
                  <Send className="h-4 w-4" />
                </button>
              </div>
            )}
          </form>
        </div>

        {/* main footer */}
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-coral text-paper">
                <Compass className="h-4.5 w-4.5" />
              </span>
              <span className="display text-base font-extrabold tracking-[0.22em] uppercase">
                Voyara
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              A premium travel & tourism booking experience — cinematic
              destinations, curated packages and a fully simulated demo
              checkout. No real payments are ever processed.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="eyebrow mb-4 text-coral">{col.title}</p>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link
                      href={l.href}
                      className="text-sm text-muted transition-colors hover:text-paper"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 text-xs text-muted md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-coral" /> Pune · Mumbai · Goa
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-coral" /> +91 98765 43210
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-coral" /> hello@voyara.travel
            </span>
          </div>
          <p>
            © {new Date().getFullYear()} Voyara (demo). Built as a demonstration
            — all payments simulated.
          </p>
        </div>
      </div>
    </footer>
  );
}
