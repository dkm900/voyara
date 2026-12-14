import type { Metadata } from "next";
import { Mail, MapPin, MessageSquare, Phone, Clock } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { Reveal } from "@/components/motion/Reveal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact us",
  description: "Reach the Voyara trip design team — we answer within a day.",
};

const CHANNELS = [
  {
    icon: <Mail className="h-5 w-5" />,
    title: "Email",
    value: "hello@voyara.travel",
    note: "Replies within one working day",
  },
  {
    icon: <Phone className="h-5 w-5" />,
    title: "Phone",
    value: "+91 98765 43210",
    note: "Mon–Sat, 9:00 – 19:00 IST",
  },
  {
    icon: <MapPin className="h-5 w-5" />,
    title: "Studios",
    value: "Pune · Mumbai · Goa",
    note: "By appointment",
  },
  {
    icon: <MessageSquare className="h-5 w-5" />,
    title: "Trip desk",
    value: "WhatsApp on request",
    note: "For booked travellers only",
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-night pt-32 pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="eyebrow mb-3 text-coral-dark">Contact</p>
          <h1 className="display text-[clamp(2.4rem,5.5vw,4rem)] font-semibold text-paper">
            Let&apos;s plan something{" "}
            <span className="italic text-coral-dark">worth the flight.</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted">
            Tell us where your head is at — a season, a city, a feeling — and
            a trip designer will come back with a sketch.
          </p>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <div className="space-y-4">
            {CHANNELS.map((c, i) => (
              <Reveal key={c.title} delay={i * 0.08}>
                <div className="flex items-start gap-4 rounded-3xl border border-line/8 bg-surface p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface text-coral">
                    {c.icon}
                  </span>
                  <div>
                    <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
                      {c.title}
                    </p>
                    <p className="mt-0.5 font-bold text-paper">{c.value}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <Clock className="h-3 w-3" /> {c.note}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
            <Reveal delay={0.35}>
              <div className="rounded-3xl bg-surface p-5 text-sm leading-relaxed text-muted">
                <b className="text-paper">Demo note:</b> this is a demonstration
                platform — messages are validated and acknowledged but not
                delivered to a real inbox.
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.15}>
            <ContactForm />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
