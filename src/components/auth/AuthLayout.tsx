import Link from "next/link";
import { TravelImage } from "@/components/TravelImage";

/** Split-screen shell for sign in / register pages. */
export function AuthLayout({
  children,
  image,
  caption,
}: {
  children: React.ReactNode;
  image: string;
  caption: string;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden lg:block">
        <TravelImage
          src={image}
          alt={caption}
          className="absolute inset-0 h-full w-full"
          imgClassName="object-cover"
          sizes="50vw"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-deep/85 via-deep/25 to-deep/40" />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <Link href="/" className="display text-2xl font-semibold text-paper">
            Voyara
          </Link>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-paper/75">{caption}</p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-night px-4 py-16">{children}</div>
    </div>
  );
}
