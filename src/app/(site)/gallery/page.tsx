import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { TravelImage } from "@/components/TravelImage";
import { EmptyState } from "@/components/ui/Card";
import { ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "A cinematic gallery of Voyara destinations and journeys — mountains, coastlines, heritage cities and more.",
};

type Tile = {
  key: string;
  src: string;
  title: string;
  subtitle: string;
  href: string;
  tall: boolean;
};

export default async function GalleryPage() {
  const [destinations, packages] = await Promise.all([
    prisma.destination.findMany({
      where: { published: true },
      include: { images: { orderBy: { sortOrder: "asc" } } },
      orderBy: [{ featured: "desc" }, { reviewCount: "desc" }],
    }),
    prisma.tourPackage.findMany({
      where: { published: true },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        destination: { select: { name: true } },
      },
      orderBy: [{ featured: "desc" }, { rating: "desc" }],
      take: 6,
    }),
  ]);

  const tiles: Tile[] = [
    ...destinations.flatMap((d) =>
      (d.images.length ? d.images : [{ url: "" }]).slice(0, 2).map((img, i) => ({
        key: `d-${d.id}-${i}`,
        src: img.url || "/images/hero-cinematic.jpg",
        title: d.name,
        subtitle: `${d.city}, ${d.country}`,
        href: `/destinations/${d.slug}`,
        tall: (i + d.name.length) % 3 === 0,
      })),
    ),
    ...packages.flatMap((p) =>
      p.images.slice(0, 1).map((img) => ({
        key: `p-${p.id}`,
        src: img.url,
        title: p.name,
        subtitle: p.destination.name,
        href: `/packages/${p.slug}`,
        tall: false,
      })),
    ),
  ];

  return (
    <div className="min-h-screen bg-night pt-32 pb-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* header */}
        <div className="max-w-3xl">
          <p className="eyebrow flex items-center gap-3 text-coral">
            <span className="h-px w-10 bg-coral" aria-hidden />
            Moments from the road
          </p>
          <h1 className="display-cinematic mt-5 text-paper text-[clamp(2.6rem,7vw,5.5rem)]">
            Gallery
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-paper-2 md:text-base">
            Destination photography from across the Voyara map — every frame
            belongs to a place you can actually book.
          </p>
        </div>

        {tiles.length === 0 ? (
          <div className="mt-16">
            <EmptyState
              title="Nothing to show yet"
              description="Gallery imagery appears as soon as destinations are published."
            />
          </div>
        ) : (
          <div className="mt-14 columns-1 gap-5 sm:columns-2 lg:columns-3">
            {tiles.map((t, i) => (
              <Link
                key={t.key}
                href={t.href}
                className="group relative mb-5 block overflow-hidden border border-white/10 break-inside-avoid"
              >
                <div
                  className={
                    t.tall ? "aspect-[3/4] w-full" : "aspect-[4/3] w-full"
                  }
                >
                  <TravelImage
                    src={t.src}
                    alt={t.title}
                    className="h-full w-full"
                    imgClassName="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 32vw"
                    priority={i < 3}
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/10 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <div className="min-w-0">
                    <h2 className="display-cinematic truncate text-paper text-lg">
                      {t.title}
                    </h2>
                    <p className="mt-1 text-[0.62rem] font-bold tracking-[0.22em] text-paper/70 uppercase">
                      {t.subtitle}
                    </p>
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/30 text-paper transition-all duration-300 group-hover:border-coral group-hover:bg-coral group-hover:text-deep">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                {i % 4 === 0 && (
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-coral transition-transform duration-500 group-hover:scale-x-100"
                  />
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
