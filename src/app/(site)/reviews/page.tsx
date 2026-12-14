import type { Metadata } from "next";
import Link from "next/link";
import { Quote, Star, PenLine } from "lucide-react";
import { prisma } from "@/lib/db";
import { EmptyState } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reviews",
  description:
    "Traveller reviews of Voyara destinations and packages — sample reviews are clearly labelled.",
};

export default async function ReviewsPage() {
  const reviews = await prisma.review.findMany({
    where: { status: "APPROVED" },
    include: {
      user: { select: { name: true } },
      package: { select: { name: true, slug: true } },
      dest: { select: { name: true, slug: true } },
    },
    orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
    take: 60,
  });

  return (
    <div className="min-h-screen bg-night pt-32 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* header */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-3 text-coral">
              <span className="h-px w-10 bg-coral" aria-hidden />
              Words from the road
            </p>
            <h1 className="display-cinematic mt-5 text-paper text-[clamp(2.6rem,7vw,5.5rem)]">
              Reviews
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-paper-2 md:text-base">
              Every review below is tied to a Voyara journey. Seeded demo
              entries are labelled <b className="text-paper">Sample</b> —
              travellers can post their own after a trip.
            </p>
          </div>
          <Link
            href="/dashboard/reviews"
            className="group inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-[0.66rem] font-bold tracking-[0.2em] text-paper uppercase transition-colors hover:border-coral hover:text-coral"
          >
            <PenLine className="h-3.5 w-3.5" />
            Write a review
          </Link>
        </div>

        {reviews.length === 0 ? (
          <div className="mt-16">
            <EmptyState
              title="No reviews yet"
              description="Approved traveller reviews will appear here."
            />
          </div>
        ) : (
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => {
              const target = r.package
                ? { href: `/packages/${r.package.slug}`, name: r.package.name }
                : r.dest
                  ? { href: `/destinations/${r.dest.slug}`, name: r.dest.name }
                  : { href: "/explore", name: "Voyara" };
              return (
                <figure
                  key={r.id}
                  className="flex h-full flex-col rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-coral/40"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex gap-0.5" aria-label={`${r.rating} out of 5`}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={
                            s <= r.rating
                              ? "h-4 w-4 text-coral"
                              : "h-4 w-4 text-sand-dark/50"
                          }
                          fill="currentColor"
                          strokeWidth={0}
                        />
                      ))}
                    </div>
                    {r.isSample && (
                      <span className="rounded-full border border-line px-2.5 py-1 text-[0.6rem] font-bold tracking-wider text-muted uppercase">
                        Sample
                      </span>
                    )}
                  </div>
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-paper-2">
                    <Quote className="mb-2 h-5 w-5 text-coral/70" />
                    {r.title && (
                      <b className="mb-1 block font-semibold text-paper">
                        {r.title}
                      </b>
                    )}
                    {r.comment}
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-2 text-xs font-bold text-coral">
                      {r.user.name.charAt(0)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-paper">
                        {r.user.name}
                      </span>
                      <Link
                        href={target.href}
                        className="block truncate text-xs text-muted transition-colors hover:text-coral"
                      >
                        {target.name}
                      </Link>
                    </span>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
