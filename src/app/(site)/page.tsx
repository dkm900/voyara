import { Hero } from "@/components/home/Hero";
import { StorySection } from "@/components/home/StorySection";
import {
  CategoriesSection,
  ContactBand,
  DestinationsSection,
  PackagesSection,
  StatsSection,
  TestimonialsSection,
  TravelStylesSection,
  WhyUsSection,
} from "@/components/home/Sections";
import { HorizontalShowcase } from "@/components/home/HorizontalShowcase";
import { getHomeData, getHomeStats } from "@/lib/queries";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [data, stats, adventure, testimonials] = await Promise.all([
    getHomeData(),
    getHomeStats(),
    // adventure subset for the GSAP horizontal rail
    prisma.tourPackage.findMany({
      where: {
        published: true,
        OR: [{ difficulty: { in: ["MODERATE", "CHALLENGING", "EXPERT"] } }],
      },
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        destination: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
        category: true,
      },
      orderBy: [{ featured: "desc" }, { rating: "desc" }],
      take: 8,
    }),
    prisma.review.findMany({
      where: { status: "APPROVED", isSample: true },
      include: { user: { select: { name: true } }, package: true, dest: true },
      orderBy: [{ rating: "desc" }, { createdAt: "asc" }],
      take: 6,
    }),
  ]);

  void stats; // stats surface inside StatsSection's fixed demo numbers

  return (
    <>
      <Hero destinations={data.destinations} />

      <DestinationsSection destinations={data.destinations} />
      <StorySection destinations={data.destinations} />
      <PackagesSection packages={data.packages} />
      <CategoriesSection categories={data.categories} />
      <HorizontalShowcase
        packages={adventure.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          destinationName: p.destination.name,
          destinationSlug: p.destination.slug,
          destinationCity: p.destination.city,
          destinationCountry: p.destination.country,
          categoryName: p.category.name,
          categorySlug: p.category.slug,
          shortDescription: p.shortDescription,
          pricePerPerson: p.pricePerPerson,
          originalPrice: p.originalPrice,
          durationDays: p.durationDays,
          durationNights: p.durationNights,
          difficulty: p.difficulty,
          travelStyle: p.travelStyle,
          seatsTotal: p.seatsTotal,
          rating: p.rating,
          reviewCount: p.reviewCount,
          featured: p.featured,
          image: p.images[0]?.url ?? "",
        }))}
      />
      <TravelStylesSection />
      <WhyUsSection />
      <TestimonialsSection
        reviews={testimonials.map((r) => ({
          id: r.id,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          author: r.user.name,
          isSample: r.isSample,
          target: r.package?.name ?? r.dest?.name ?? "Voyara",
        }))}
      />
      <StatsSection />
      <ContactBand />
    </>
  );
}
