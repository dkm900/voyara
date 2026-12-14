import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { getPackageDetail } from "@/lib/queries";
import { getSessionUser } from "@/lib/auth";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { TravelImage } from "@/components/TravelImage";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Book your trip" };

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BookingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/booking/${slug}`)}`);
  }

  const pkg = await getPackageDetail(slug);
  if (!pkg) notFound();
  if (pkg.dates.length === 0) {
    redirect(`/packages/${slug}?soldout=1`);
  }

  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const initialDate =
    pkg.dates.find((d) => d.id === str("date"))?.id ?? pkg.dates[0].id;
  const initialAdults = Math.min(20, Math.max(pkg.minTravellers, Number(str("adults")) || 2));
  const initialChildren = Math.min(10, Math.max(0, Number(str("children")) || 0));

  return (
    <div className="min-h-screen bg-night pt-28 pb-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Link
          href={`/packages/${slug}`}
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-paper"
        >
          <ChevronLeft className="h-4 w-4" /> Back to package
        </Link>

        {/* trip header */}
        <div className="mb-8 flex items-center gap-4 overflow-hidden rounded-3xl border border-line/8 bg-surface p-4 shadow-card">
          <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl">
            <TravelImage
              src={pkg.image}
              alt={pkg.name}
              className="absolute inset-0 h-full w-full"
              sizes="112px"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tracking-widest text-coral-dark uppercase">
              {pkg.categoryName} · {pkg.durationDays} days
            </p>
            <h1 className="display truncate text-xl font-semibold text-paper md:text-2xl">
              {pkg.name}
            </h1>
            <p className="truncate text-sm text-muted">
              {pkg.destinationName}, {pkg.destinationCountry}
            </p>
          </div>
        </div>

        <BookingWizard
          pkg={{
            slug: pkg.slug,
            name: pkg.name,
            pricePerPerson: pkg.pricePerPerson,
            childPrice: pkg.childPrice,
            minTravellers: pkg.minTravellers,
            maxTravellers: pkg.maxTravellers,
            image: pkg.image,
            durationDays: pkg.durationDays,
            destinationName: pkg.destinationName,
            dates: pkg.dates,
          }}
          initial={{ dateId: initialDate, adults: initialAdults, children: initialChildren }}
          userName={user.name}
          userEmail={user.email}
          userPhone={user.phone ?? ""}
        />
      </div>
    </div>
  );
}
