import Link from "next/link";
import { Compass, SearchX } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { buttonStyles } from "@/components/ui/button-styles";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  const [user, destinations, stats] = await Promise.all([
    getSessionUser(),
    prisma.destination.findMany({
      where: { published: true },
      select: { slug: true, name: true, images: { where: { sortOrder: 0 }, take: 1 } },
      take: 4,
    }),
    prisma.$queryRaw<{ booked: bigint }[]>`
      SELECT COALESCE(COUNT(*), 0)::bigint AS booked
      FROM "Booking" WHERE status IN ('CONFIRMED', 'PENDING')
    `,
  ]);

  const booked = Number(stats[0]?.booked ?? 0);

  return (
    <>
      <Navbar user={user} />
      <main className="bg-night">
        <section className="relative overflow-hidden px-5 py-24 text-center">
          {/* oversized ghost number */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-6 display select-none text-center text-[10rem] font-bold leading-none text-paper/5 sm:text-[16rem]"
            style={{ letterSpacing: "-0.05em" }}
          >
            404
          </span>

          <div className="relative mx-auto max-w-xl">
            <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-full bg-surface text-coral">
              <SearchX className="h-7 w-7" />
            </div>
            <p className="eyebrow mb-4">Wrong turn</p>
            <h1 className="display text-4xl leading-tight font-semibold text-paper sm:text-5xl">
              This trail ends here.
            </h1>
            <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted">
              The page you&apos;re looking for has drifted off the map — it may have been renamed, removed,
              or never existed. {booked > 0 && `Good news: ${booked} trips are still very much on schedule.`}
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/" className={buttonStyles("gold")}>
                Back to home
              </Link>
              <Link href="/explore" className={buttonStyles("outline")}>
                Browse trips
              </Link>
            </div>

            {destinations.length > 0 && (
              <div className="mt-12">
                <p className="eyebrow mb-4 flex items-center justify-center gap-2">
                  <Compass className="h-3.5 w-3.5 text-coral" />
                  Or wander these instead
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {destinations.map((d) => (
                    <Link
                      key={d.slug}
                      href={`/destinations/${d.slug}`}
                      className="rounded-full border border-line/12 bg-surface px-4 py-2 text-xs font-semibold tracking-wide text-paper-2 uppercase transition hover:border-coral hover:text-coral-dark hover:shadow-card"
                    >
                      {d.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
