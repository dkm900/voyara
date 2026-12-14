"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutGrid,
  List,
  MapPin,
  Package,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
  ChevronDown,
  SearchX,
} from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { cn } from "@/lib/utils";
import { DestinationCard } from "@/components/cards/DestinationCard";
import { PackageCard } from "@/components/cards/PackageCard";
import { Button } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import type { DestinationCard as Dest, PackageCard as Pkg, Paginated } from "@/types";

type Props = {
  destinations: Array<{
    slug: string;
    name: string;
    city: string;
    state: string;
    country: string;
    type: string;
  }>;
  categories: Array<{ slug: string; name: string }>;
  countries: string[];
};

const DIFFICULTIES = ["EASY", "MODERATE", "CHALLENGING", "EXPERT"];
const TYPES = [
  "BEACH",
  "MOUNTAIN",
  "HILL_STATION",
  "HERITAGE",
  "WILDLIFE",
  "CITY",
  "ISLAND",
  "CULTURAL",
  "ADVENTURE",
];
const DURATIONS = [
  { value: "short", label: "1–3 days (short)" },
  { value: "week", label: "4–7 days (a week)" },
  { value: "long", label: "8+ days (extended)" },
];
const BUDGETS = [
  { value: "", label: "Any budget" },
  { value: "0-10000", label: "Under ₹10,000" },
  { value: "10000-25000", label: "₹10k – ₹25k" },
  { value: "25000-50000", label: "₹25k – ₹50k" },
  { value: "50000-999999", label: "₹50k & above" },
];
const SORTS = [
  { value: "", label: "Recommended" },
  { value: "price_asc", label: "Price: low → high" },
  { value: "price_desc", label: "Price: high → low" },
  { value: "rating", label: "Highest rated" },
  { value: "popular", label: "Most popular" },
  { value: "duration", label: "Shortest first" },
  { value: "newest", label: "Newest" },
];

type Tab = "packages" | "destinations";

export function ExploreExplorer({ destinations, categories, countries }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const tab = (params.get("tab") as Tab) || "packages";
  const [mobileFilters, setMobileFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pkgData, setPkgData] = useState<Paginated<Pkg> | null>(null);
  const [destData, setDestData] = useState<Dest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const firstRender = useRef(true);

  const setParam = useCallback(
    (key: string, value?: string) => {
      const next = new URLSearchParams(params.toString());
      if (!value) next.delete(key);
      else next.set(key, value);
      if (key !== "page") next.delete("page");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [params, pathname, router],
  );

  const clearAll = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  const activeCount = useMemo(() => {
    let n = 0;
    for (const [k, v] of params.entries()) {
      if (!["tab", "page", "sort", "view"].includes(k) && v) n++;
    }
    return n;
  }, [params]);

  /* debounced free-text search */
  const [searchText, setSearchText] = useState(params.get("q") ?? "");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    setSearchText(params.get("q") ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get("q")]);
  const onSearchText = (value: string) => {
    setSearchText(value);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setParam("q", value.trim()), 350);
  };

  /* ------------------------- data fetching ------------------------- */

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!firstRender.current) setLoading(true);
      firstRender.current = false;
      setError(null);
      try {
        if (tab === "packages") {
          const qs = params.toString();
          const data = await api.get<Paginated<Pkg>>(`/api/packages?${qs}`);
          if (alive) setPkgData(data);
        } else {
          const qs = params.toString();
          const data = await api.get<{ items: Dest[] }>(`/api/destinations?${qs}`);
          if (alive) setDestData(data.items);
        }
      } catch (e) {
        if (alive) setError(errorMessage(e));
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, [params, tab]);

  /* ----------------------------- UI -------------------------------- */

  const filterPanel = (
    <div className="space-y-6">
      <FilterGroup label="Trip type">
        <SelectFilter
          value={params.get("category") ?? ""}
          onChange={(v) => setParam("category", v)}
          options={[
            { value: "", label: "All categories" },
            ...categories.map((c) => ({ value: c.slug, label: c.name })),
          ]}
        />
      </FilterGroup>

      <FilterGroup label="Destination">
        <SelectFilter
          value={params.get("destination") ?? ""}
          onChange={(v) => setParam("destination", v)}
          options={[
            { value: "", label: "Anywhere" },
            ...destinations.map((d) => ({ value: d.slug, label: `${d.name} — ${d.city}` })),
          ]}
        />
      </FilterGroup>

      <FilterGroup label="Country">
        <SelectFilter
          value={params.get("country") ?? ""}
          onChange={(v) => setParam("country", v)}
          options={[
            { value: "", label: "All countries" },
            ...countries.map((c) => ({ value: c, label: c })),
          ]}
        />
      </FilterGroup>

      <FilterGroup label="Destination type">
        <SelectFilter
          value={params.get("type") ?? ""}
          onChange={(v) => setParam("type", v)}
          options={[
            { value: "", label: "Any type" },
            ...TYPES.map((t) => ({ value: t, label: t.replace("_", " ").toLowerCase() })),
          ]}
        />
      </FilterGroup>

      <FilterGroup label="Budget (per person)">
        <SelectFilter
          value={
            params.get("minPrice") && params.get("maxPrice")
              ? `${params.get("minPrice")}-${params.get("maxPrice")}`
              : ""
          }
          onChange={(v) => {
            const next = new URLSearchParams(params.toString());
            const [min, max] = v.split("-");
            if (min) next.set("minPrice", min);
            else next.delete("minPrice");
            if (max && max !== "999999") next.set("maxPrice", max);
            else next.delete("maxPrice");
            next.delete("page");
            router.replace(`${pathname}?${next.toString()}`, { scroll: false });
          }}
          options={BUDGETS.map((b) => ({ value: b.value, label: b.label }))}
        />
      </FilterGroup>

      <FilterGroup label="Duration">
        <SelectFilter
          value={params.get("duration") ?? ""}
          onChange={(v) => setParam("duration", v)}
          options={[
            { value: "", label: "Any length" },
            ...DURATIONS.map((d) => ({ value: d.value, label: d.label })),
          ]}
        />
      </FilterGroup>

      <FilterGroup label="Difficulty">
        <div className="flex flex-wrap gap-2">
          {DIFFICULTIES.map((d) => {
            const on = params.get("difficulty") === d;
            return (
              <button
                key={d}
                onClick={() => setParam("difficulty", on ? "" : d)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[0.7rem] font-bold tracking-wide uppercase transition",
                  on
                    ? "border-line bg-surface text-paper"
                    : "border-line/15 text-muted hover:border-line/40",
                )}
              >
                {d}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup label="Travellers">
        <SelectFilter
          value={params.get("travellers") ?? ""}
          onChange={(v) => setParam("travellers", v)}
          options={[
            { value: "", label: "Any group size" },
            { value: "1", label: "1 traveller" },
            { value: "2", label: "2 travellers" },
            { value: "4", label: "4 travellers" },
            { value: "6", label: "6 travellers" },
            { value: "10", label: "10+ travellers" },
          ]}
        />
      </FilterGroup>

      <FilterGroup label="Travel style">
        <SelectFilter
          value={params.get("travelStyle") ?? ""}
          onChange={(v) => setParam("travelStyle", v)}
          options={[
            { value: "", label: "Any style" },
            { value: "SOLO", label: "Solo" },
            { value: "FAMILY", label: "Family" },
            { value: "FRIENDS", label: "Friends" },
            { value: "COUPLE", label: "Couples" },
            { value: "HONEYMOON", label: "Honeymoon" },
          ]}
        />
      </FilterGroup>

      {activeCount > 0 && (
        <Button variant="outline" size="sm" className="w-full" onClick={clearAll}>
          <X className="h-3.5 w-3.5" /> Clear all filters ({activeCount})
        </Button>
      )}
    </div>
  );

  const total = tab === "packages" ? pkgData?.total ?? 0 : destData?.length ?? 0;

  return (
    <div className="min-h-screen bg-night pt-28 pb-24">
      {/* header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="eyebrow mb-3 text-coral-dark">Discovery</p>
          <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)] font-semibold text-paper">
            Explore {tab === "packages" ? "trips" : "destinations"}
          </h1>
        </div>

        {/* tabs + search + sort */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1 rounded-full border border-line/10 bg-surface p-1.5">
            {(
              [
                { id: "packages", label: "Packages", icon: Package },
                { id: "destinations", label: "Destinations", icon: MapPin },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setParam("tab", t.id === "packages" ? "" : t.id)}
                className={cn(
                  "relative flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition",
                  tab === t.id ? "text-paper" : "text-muted hover:text-paper",
                )}
              >
                {tab === t.id && (
                  <motion.span
                    layoutId="explore-tab"
                    className="absolute inset-0 -z-10 rounded-full bg-surface"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-1 items-center gap-3 lg:max-w-xl lg:justify-end">
            <div className="relative flex-1 lg:max-w-sm">
              <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-muted" />
              <input
                value={searchText}
                onChange={(e) => onSearchText(e.target.value)}
                placeholder="Search by name, city, vibe…"
                aria-label="Search"
                className="h-11 w-full rounded-full border border-line/12 bg-surface pl-11 pr-4 text-sm outline-none transition focus:border-coral focus:ring-4 focus:ring-coral/15"
              />
            </div>

            <div className="relative">
              <select
                value={params.get("sort") ?? ""}
                onChange={(e) => setParam("sort", e.target.value)}
                aria-label="Sort by"
                className="h-11 cursor-pointer appearance-none rounded-full border border-line/12 bg-surface pr-9 pl-4 text-sm font-medium outline-none transition focus:border-coral"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-muted" />
            </div>

            <button
              onClick={() => setMobileFilters(true)}
              className="relative flex h-11 items-center gap-2 rounded-full border border-line/12 bg-surface px-4 text-sm font-semibold lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeCount > 0 && (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-coral text-[0.6rem] font-bold text-paper">
                  {activeCount}
                </span>
              )}
            </button>

            {tab === "packages" && (
              <div className="hidden gap-1 rounded-full border border-line/10 bg-surface p-1 sm:flex">
                {[
                  { v: "", icon: LayoutGrid, label: "Grid" },
                  { v: "list", icon: List, label: "List" },
                ].map((m) => (
                  <button
                    key={m.label}
                    onClick={() => setParam("view", m.v)}
                    aria-label={`${m.label} view`}
                    className={cn(
                      "grid h-9 w-9 place-items-center rounded-full transition",
                      (params.get("view") ?? "") === m.v
                        ? "bg-surface text-paper"
                        : "text-muted hover:text-paper",
                    )}
                  >
                    <m.icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* body */}
        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-3xl border border-line/8 bg-surface p-5 shadow-card">
              <div className="mb-5 flex items-center gap-2 border-b border-line/8 pb-4">
                <SlidersHorizontal className="h-4 w-4 text-coral-dark" />
                <span className="text-sm font-bold text-paper">Filters</span>
              </div>
              {filterPanel}
            </div>
          </aside>

          <div>
            <div className="mb-5 flex items-center justify-between text-sm text-muted">
              <span>
                {loading ? (
                  "Searching…"
                ) : (
                  <>
                    <b className="text-paper">{total}</b> {total === 1 ? "result" : "results"}
                    {activeCount > 0 && ` · ${activeCount} filter${activeCount > 1 ? "s" : ""} applied`}
                  </>
                )}
              </span>
            </div>

            {error && (
              <div className="mb-6 rounded-2xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                {error}
              </div>
            )}

            {loading ? (
              <div
                className={cn(
                  "grid gap-6",
                  (params.get("view") ?? "") === "list"
                    ? "grid-cols-1"
                    : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
                )}
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-[16/11] rounded-3xl" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                ))}
              </div>
            ) : tab === "packages" ? (
              pkgData && pkgData.items.length > 0 ? (
                <>
                  <div
                    className={cn(
                      (params.get("view") ?? "") === "list"
                        ? "grid grid-cols-1 gap-5"
                        : "grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3",
                    )}
                  >
                    {pkgData.items.map((p, i) => (
                      <PackageCard key={p.id} pkg={p} index={i} />
                    ))}
                  </div>

                  {pkgData.totalPages > 1 && (
                    <div className="mt-10 flex items-center justify-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pkgData.page <= 1}
                        onClick={() => setParam("page", String(pkgData.page - 1))}
                      >
                        Previous
                      </Button>
                      <span className="px-3 text-sm text-muted">
                        Page <b className="text-paper">{pkgData.page}</b> of{" "}
                        {pkgData.totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pkgData.page >= pkgData.totalPages}
                        onClick={() => setParam("page", String(pkgData.page + 1))}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={<SearchX className="h-8 w-8" />}
                  title="No trips match those filters"
                  description="Try widening your budget, removing a filter or searching another destination."
                  action={
                    <Button onClick={clearAll} variant="dark">
                      <X className="h-4 w-4" /> Clear all filters
                    </Button>
                  }
                />
              )
            ) : destData && destData.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {destData.map((d, i) => (
                  <DestinationCard key={d.id} dest={d} index={i} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles className="h-8 w-8" />}
                title="Nothing here yet"
                description="No destinations match your search. Clear the filters and start again."
                action={
                  <Button onClick={clearAll} variant="dark">
                    Clear filters
                  </Button>
                }
              />
            )}
          </div>
        </div>
      </div>

      {/* mobile filter sheet */}
      <AnimatePresence>
        {mobileFilters && (
          <div className="fixed inset-0 z-70 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-deep/60 backdrop-blur-sm"
              onClick={() => setMobileFilters(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-night p-6 pb-10"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="display text-lg font-semibold">Filters</span>
                <button
                  onClick={() => setMobileFilters(false)}
                  aria-label="Close filters"
                  className="rounded-full p-2 hover:bg-surface/8"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {filterPanel}
              <Button className="mt-6 w-full" onClick={() => setMobileFilters(false)}>
                Show {total} results
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* --------------------------- filter atoms --------------------------- */

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2.5 text-[0.68rem] font-bold tracking-widest text-muted uppercase">
        {label}
      </p>
      {children}
    </div>
  );
}

function SelectFilter({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-xl border border-line/12 bg-night-2 px-3.5 py-2.5 pr-9 text-sm outline-none transition focus:border-coral focus:ring-4 focus:ring-coral/15"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute inset-y-0 right-3 my-auto h-4 w-4 text-muted" />
    </div>
  );
}
