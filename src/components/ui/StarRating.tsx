"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/** Read-only star rating with half-star support via clip. */
export function StarRating({
  rating,
  size = 14,
  className,
  showValue = false,
  count,
}: {
  rating: number;
  size?: number;
  className?: string;
  showValue?: boolean;
  count?: number;
}) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      aria-label={`Rated ${rating} out of 5`}
    >
      <span className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = rounded >= i ? 1 : rounded >= i - 0.5 ? 0.5 : 0;
          return (
            <span
              key={i}
              className="relative inline-block"
              style={{ width: size, height: size }}
            >
              <Star
                className="absolute inset-0 text-sand-dark"
                style={{ width: size, height: size }}
                fill="currentColor"
                strokeWidth={0}
              />
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star
                  className="text-coral"
                  style={{ width: size, height: size }}
                  fill="currentColor"
                  strokeWidth={0}
                />
              </span>
            </span>
          );
        })}
      </span>
      {showValue && (
        <span className="text-xs font-semibold text-paper-2">
          {rating.toFixed(1)}
        </span>
      )}
      {count !== undefined && (
        <span className="text-xs text-muted">({count})</span>
      )}
    </span>
  );
}

/** Interactive star picker for review forms. */
export function StarInput({
  value,
  onChange,
  id = "rating",
}: {
  value: number;
  onChange: (v: number) => void;
  id?: string;
}) {
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} star${i > 1 ? "s" : ""}`}
          onClick={() => onChange(i)}
          className="rounded p-1 transition-transform hover:scale-115 focus-visible:outline-2 focus-visible:outline-coral"
        >
          <Star
            className={cn(
              "h-7 w-7 transition-colors",
              value >= i ? "text-coral" : "text-sand-dark",
            )}
            fill="currentColor"
            strokeWidth={0}
          />
        </button>
      ))}
      <span id={id} className="ml-2 text-xs text-muted">
        {value ? `${value}/5` : "Not rated"}
      </span>
    </div>
  );
}
