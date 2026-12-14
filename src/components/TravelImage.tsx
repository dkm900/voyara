"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { ImageOff } from "lucide-react";

type Props = {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  /** object-position helper, e.g. "object-center" */
  position?: string;
  quality?: number;
};

/**
 * Image with graceful fallbacks:
 *  1. local /images or Cloudinary URL via next/image
 *  2. on error → gradient placeholder with an icon (never a broken frame)
 */
export function TravelImage({
  src,
  alt,
  className,
  imgClassName,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority,
  position = "object-center",
  quality = 82,
}: Props) {
  const [failed, setFailed] = useState(false);
  const usable = src && src.length > 0;

  if (!usable || failed) {
    return (
      <div
        aria-label={alt}
        role="img"
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-surface-2 via-surface-2 to-surface",
          className,
        )}
      >
        <ImageOff className="h-8 w-8 text-muted" aria-hidden />
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        priority={priority}
        onError={() => setFailed(true)}
        className={cn(
          "h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          imgClassName ?? "hover:scale-105",
          position,
        )}
      />
    </div>
  );
}
