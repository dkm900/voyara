"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Client-side sort dropdown. Server callers pass only serializable data
 * (base path + current params) — never functions — per RSC constraints.
 */
export function SortSelect({
  value,
  options,
  basePath,
  params = {},
  defaultSort,
  label = "Sort",
  className,
  dark = false,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  basePath: string;
  params?: Record<string, string>;
  defaultSort?: string;
  label?: string;
  className?: string;
  dark?: boolean;
}) {
  const router = useRouter();
  const onChange = (v: string) => {
    const merged = { ...params, sort: v };
    const next = new URLSearchParams();
    for (const [k, val] of Object.entries(merged)) {
      if (!val || k === "page") continue; // sorting resets pagination
      if (k === "sort" && val === defaultSort) continue;
      next.set(k, val);
    }
    const qs = next.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };
  return (
    <div className={cn("relative flex items-center gap-2", className)}>
      <label
        htmlFor="sort-select"
        className={cn(
          "text-xs font-semibold",
          dark ? "text-paper/70" : "text-muted",
        )}
      >
        {label}
      </label>
      <div className="relative">
        <select
          id="sort-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "cursor-pointer appearance-none rounded-full border py-2 pr-9 pl-4 text-xs font-semibold outline-none transition focus:border-coral",
            dark
              ? "border-white/20 bg-surface/10 text-paper"
              : "border-line/12 bg-surface text-paper",
          )}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value} className="text-paper">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute inset-y-0 right-3 my-auto h-3.5 w-3.5 text-muted" />
      </div>
    </div>
  );
}
