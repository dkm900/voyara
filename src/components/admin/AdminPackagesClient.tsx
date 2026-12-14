"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Package as PackageIcon,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import { cn, formatINR } from "@/lib/utils";

type PkgRow = {
  id: string;
  name: string;
  slug: string;
  destinationName: string;
  categoryName: string;
  pricePerPerson: number;
  durationDays: number;
  difficulty: string;
  featured: boolean;
  published: boolean;
  rating: number;
  reviewCount: number;
  bookingCount: number;
  dateCount: number;
  image: string;
};

type Form = {
  id: string;
  name: string;
  slug: string;
  destinationId: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  pricePerPerson: number;
  originalPrice: number | null;
  childPrice: number | null;
  durationDays: number;
  durationNights: number | null;
  difficulty: string;
  travelStyle: string | null;
  includes: string[];
  excludes: string[];
  accommodation: string;
  cancellationPolicy: string;
  minTravellers: number;
  maxTravellers: number | null;
  seatsTotal: number;
  featured: boolean;
  published: boolean;
  images: Array<{ url: string; alt?: string }>;
  itinerary: Array<{ dayNumber: number; title: string; description: string; meals: string; stay: string }>;
  dates: Array<{ date: string; seatsTotal: number; priceOverride: number | null }>;
};

const blankForm = (destId: string, catId: string): Form => ({
  id: "",
  name: "",
  slug: "",
  destinationId: destId,
  categoryId: catId,
  shortDescription: "",
  description: "",
  pricePerPerson: 14999,
  originalPrice: null,
  childPrice: null,
  durationDays: 4,
  durationNights: 3,
  difficulty: "MODERATE",
  travelStyle: null,
  includes: ["Hotel accommodation", "Daily breakfast", "All transfers"],
  excludes: ["Flights", "Lunches", "Personal expenses"],
  accommodation: "",
  cancellationPolicy:
    "Free cancellation up to 15 days before departure — full refund minus processing fee. 7–14 days: 50% refund. Within 7 days: non-refundable.",
  minTravellers: 2,
  maxTravellers: 12,
  seatsTotal: 24,
  featured: false,
  published: true,
  images: [{ url: "/images/hero-cinematic.jpg" }],
  itinerary: [
    { dayNumber: 1, title: "Arrival & orientation", description: "Meet your trip lead, transfer to the hotel, evening at leisure.", meals: "Dinner", stay: "Hotel" },
  ],
  dates: [
    { date: new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10), seatsTotal: 24, priceOverride: null },
  ],
});

export function AdminPackagesClient() {
  const toast = useToast();
  const [items, setItems] = useState<PkgRow[] | null>(null);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [dests, setDests] = useState<Array<{ id: string; name: string }>>([]);
  const [cats, setCats] = useState<Array<{ id: string; name: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ items: PkgRow[] }>("/api/admin/packages");
      setItems(res.items);
    } catch (e) {
      toast.error("Couldn't load packages", errorMessage(e));
      setItems([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
    (async () => {
      try {
        const [d, c] = await Promise.all([
          api.get<{ items: Array<{ id: string; name: string }> }>("/api/admin/destinations"),
          api.get<{ items: Array<{ id: string; name: string }> }>("/api/categories"),
        ]);
        setDests(d.items);
        setCats(c.items);
      } catch (e) {
        toast.error("Couldn't load form data", errorMessage(e));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const openNew = () => {
    if (!dests.length || !cats.length) {
      toast.error("Missing data", "Destinations and categories must exist first.");
      return;
    }
    setForm(blankForm(dests[0].id, cats[0].id));
    setError(null);
  };

  const openEdit = async (id: string) => {
    setError(null);
    try {
      const res = await api.get<{ package: Record<string, unknown> }>(
        `/api/admin/packages/${id}`,
      );
      const p = res.package as Record<string, unknown>;
      setForm({
        id: p.id as string,
        name: p.name as string,
        slug: p.slug as string,
        destinationId: p.destinationId as string,
        categoryId: p.categoryId as string,
        shortDescription: p.shortDescription as string,
        description: p.description as string,
        pricePerPerson: p.pricePerPerson as number,
        originalPrice: (p.originalPrice as number | null) ?? null,
        childPrice: (p.childPrice as number | null) ?? null,
        durationDays: p.durationDays as number,
        durationNights: (p.durationNights as number | null) ?? null,
        difficulty: p.difficulty as string,
        travelStyle: (p.travelStyle as string | null) ?? null,
        includes: (p.includes as string[]) ?? [],
        excludes: (p.excludes as string[]) ?? [],
        accommodation: p.accommodation as string,
        cancellationPolicy: p.cancellationPolicy as string,
        minTravellers: p.minTravellers as number,
        maxTravellers: (p.maxTravellers as number | null) ?? null,
        seatsTotal: p.seatsTotal as number,
        featured: p.featured as boolean,
        published: p.published as boolean,
        images: (p.images as Array<{ url: string; alt?: string }>) ?? [],
        itinerary: ((p.itinerary as Form["itinerary"]) ?? []).map((d) => ({
          dayNumber: d.dayNumber,
          title: d.title,
          description: d.description,
          meals: d.meals ?? "",
          stay: d.stay ?? "",
        })),
        dates: ((p.dates as Array<{ date: string; seatsTotal: number; priceOverride: number | null }>) ?? []).map(
          (d) => ({
            date: new Date(d.date).toISOString().slice(0, 10),
            seatsTotal: d.seatsTotal,
            priceOverride: d.priceOverride ?? null,
          }),
        ),
      });
    } catch (e) {
      toast.error("Couldn't load package", errorMessage(e));
    }
  };

  const save = async () => {
    if (!form) return;
    if (!form.itinerary.length || !form.dates.length) {
      setError("Add at least one itinerary day and one departure date.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (form.id) {
        await api.patch(`/api/admin/packages/${form.id}`, form);
        toast.success("Package updated");
      } else {
        await api.post("/api/admin/packages", form);
        toast.success("Package created");
      }
      setForm(null);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p: PkgRow) => {
    if (!confirm(`Delete "${p.name}"? Bookings history will unpublish it instead.`)) return;
    try {
      const res = await api.del<{ unpublished?: boolean; bookings?: number }>(
        `/api/admin/packages/${p.id}`,
      );
      toast.success(
        res.unpublished
          ? `Unpublished (has ${res.bookings} booking(s))`
          : "Package deleted",
      );
      await load();
    } catch (e) {
      toast.error("Couldn't delete", errorMessage(e));
    }
  };

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const body = await res.json();
      if (!body.ok) throw new Error(body.error ?? "Upload failed");
      setForm((prev) =>
        prev ? { ...prev, images: [...prev.images, { url: body.data.url }] } : prev,
      );
      toast.success("Image added");
    } catch (e) {
      toast.error("Upload failed", errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const filtered = (items ?? []).filter((p) =>
    q ? [p.name, p.destinationName, p.categoryName].some((v) => v.toLowerCase().includes(q.toLowerCase())) : true,
  );

  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setForm((prev) => (prev ? { ...prev, [k]: v } : prev));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-ink-300" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search packages…"
            className="h-11 w-full rounded-full border border-ink-900/12 bg-white pl-11 pr-4 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
            aria-label="Search packages"
          />
        </div>
        <span className="text-sm text-ink-400">
          <b className="text-ink-900">{items?.length ?? 0}</b> total
        </span>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> New package
        </Button>
      </div>

      {items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-48 rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<PackageIcon className="h-8 w-8" />}
          title="No packages found"
          description="Create one, or adjust your search."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card"
            >
              <div className="relative h-32">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image || "/images/hero-cinematic.jpg"} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink-950/85 to-transparent p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-cream">{p.name}</p>
                    <p className="truncate text-[0.65rem] text-cream/70">
                      {p.destinationName} · {p.durationDays}d
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[0.55rem] font-bold uppercase",
                        p.published ? "bg-success/90 text-white" : "bg-ink-900/80 text-cream",
                      )}
                    >
                      {p.published ? "Live" : "Draft"}
                    </span>
                    {p.featured && (
                      <span className="rounded-full bg-gold px-2.5 py-1 text-[0.55rem] font-bold text-ink-950 uppercase">
                        ★
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex-1 px-4 py-3.5 text-xs text-ink-400">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink-900">{formatINR(p.pricePerPerson)}</span>
                  <span>{p.categoryName}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span>{p.bookingCount} bookings · {p.dateCount} dates</span>
                  <span>★ {p.rating.toFixed(1)} ({p.reviewCount})</span>
                </div>
              </div>
              <div className="flex gap-2 border-t border-ink-900/6 px-4 py-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(p.id)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button size="sm" variant="ghost" className="text-danger" onClick={() => remove(p)}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* editor */}
      {form && (
        <div className="fixed inset-0 z-80 flex justify-end">
          <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={() => setForm(null)} />
          <div className="relative flex h-full w-full max-w-4xl flex-col overflow-y-auto bg-cream shadow-luxe">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-900/10 bg-cream/95 px-6 py-4 backdrop-blur">
              <h2 className="display text-xl font-semibold text-ink-900">
                {form.id ? `Edit ${form.name}` : "New package"}
              </h2>
              <button onClick={() => setForm(null)} aria-label="Close" className="rounded-full p-2 text-ink-400 hover:bg-ink-900/8">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 px-6 py-6">
              {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                  {error}
                </div>
              )}

              {/* basics */}
              <section className="space-y-4">
                <SectionTitle>Basics</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Name"
                    required
                    value={form.name}
                    onChange={(e) => {
                      set("name", e.target.value);
                      if (!form.id)
                        set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""));
                    }}
                  />
                  <Input label="Slug" required value={form.slug} onChange={(e) => set("slug", e.target.value)} />
                  <Select
                    label="Destination"
                    required
                    value={form.destinationId}
                    onChange={(e) => set("destinationId", e.target.value)}
                    options={dests.map((d) => ({ value: d.id, label: d.name }))}
                  />
                  <Select
                    label="Category"
                    required
                    value={form.categoryId}
                    onChange={(e) => set("categoryId", e.target.value)}
                    options={cats.map((c) => ({ value: c.id, label: c.name }))}
                  />
                </div>
                <Textarea
                  label="Short description"
                  required
                  rows={2}
                  value={form.shortDescription}
                  onChange={(e) => set("shortDescription", e.target.value)}
                />
                <Textarea
                  label="Full description"
                  required
                  rows={4}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                />
              </section>

              {/* pricing & logistics */}
              <section className="space-y-4">
                <SectionTitle>Pricing & logistics</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input label="Price / person (₹)" type="number" required value={form.pricePerPerson} onChange={(e) => set("pricePerPerson", Number(e.target.value))} />
                  <Input label="Original price (₹)" type="number" value={form.originalPrice ?? ""} onChange={(e) => set("originalPrice", e.target.value ? Number(e.target.value) : null)} />
                  <Input label="Child price (₹)" type="number" value={form.childPrice ?? ""} onChange={(e) => set("childPrice", e.target.value ? Number(e.target.value) : null)} />
                  <Input label="Duration (days)" type="number" required value={form.durationDays} onChange={(e) => set("durationDays", Number(e.target.value))} />
                  <Input label="Nights" type="number" value={form.durationNights ?? ""} onChange={(e) => set("durationNights", e.target.value ? Number(e.target.value) : null)} />
                  <Input label="Seats per date" type="number" required value={form.seatsTotal} onChange={(e) => set("seatsTotal", Number(e.target.value))} />
                  <Input label="Min travellers" type="number" required value={form.minTravellers} onChange={(e) => set("minTravellers", Number(e.target.value))} />
                  <Input label="Max travellers" type="number" value={form.maxTravellers ?? ""} onChange={(e) => set("maxTravellers", e.target.value ? Number(e.target.value) : null)} />
                  <Select
                    label="Difficulty"
                    value={form.difficulty}
                    onChange={(e) => set("difficulty", e.target.value)}
                    options={["EASY", "MODERATE", "CHALLENGING", "EXPERT"].map((d) => ({ value: d, label: d }))}
                  />
                  <Select
                    label="Travel style"
                    value={form.travelStyle ?? ""}
                    onChange={(e) => set("travelStyle", e.target.value || null)}
                    options={[
                      { value: "", label: "Any / none" },
                      ...["SOLO", "FAMILY", "FRIENDS", "COUPLE", "HONEYMOON"].map((s) => ({ value: s, label: s })),
                    ]}
                  />
                </div>
                <Textarea label="Accommodation" required rows={2} value={form.accommodation} onChange={(e) => set("accommodation", e.target.value)} />
                <Textarea label="Cancellation policy" required rows={3} value={form.cancellationPolicy} onChange={(e) => set("cancellationPolicy", e.target.value)} />
              </section>

              {/* inclusions */}
              <section className="space-y-4">
                <SectionTitle>Inclusions</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <LinesBox label="Included (one per line)" rows={form.includes} onChange={(r) => set("includes", r)} />
                  <LinesBox label="Excluded (one per line)" rows={form.excludes} onChange={(r) => set("excludes", r)} />
                </div>
              </section>

              {/* itinerary */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <SectionTitle>Day-wise itinerary</SectionTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() =>
                      set("itinerary", [
                        ...form.itinerary,
                        {
                          dayNumber: form.itinerary.length + 1,
                          title: "",
                          description: "",
                          meals: "Breakfast",
                          stay: "Hotel",
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add day
                  </Button>
                </div>
                <div className="space-y-3">
                  {form.itinerary.map((d, i) => (
                    <div key={i} className="rounded-2xl border border-ink-900/10 bg-white p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink-900 text-xs font-bold text-gold">
                          D{d.dayNumber}
                        </span>
                        <button
                          onClick={() =>
                            set(
                              "itinerary",
                              form.itinerary.filter((_, j) => j !== i).map((x, j) => ({ ...x, dayNumber: j + 1 })),
                            )
                          }
                          aria-label="Remove day"
                          className="rounded-full p-1.5 text-danger hover:bg-danger/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input label="Title" value={d.title} onChange={(e) => set("itinerary", form.itinerary.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                        <div className="grid grid-cols-2 gap-3">
                          <Input label="Meals" value={d.meals} onChange={(e) => set("itinerary", form.itinerary.map((x, j) => (j === i ? { ...x, meals: e.target.value } : x)))} />
                          <Input label="Stay" value={d.stay} onChange={(e) => set("itinerary", form.itinerary.map((x, j) => (j === i ? { ...x, stay: e.target.value } : x)))} />
                        </div>
                      </div>
                      <div className="mt-3">
                        <Textarea label="Description" rows={2} value={d.description} onChange={(e) => set("itinerary", form.itinerary.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* dates */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <SectionTitle>Departure dates</SectionTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() =>
                      set("dates", [
                        ...form.dates,
                        { date: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10), seatsTotal: form.seatsTotal, priceOverride: null },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add date
                  </Button>
                </div>
                <div className="space-y-2.5">
                  {form.dates.map((d, i) => (
                    <div key={i} className="flex flex-wrap items-end gap-3 rounded-2xl border border-ink-900/10 bg-white p-4">
                      <Input
                        label="Date"
                        type="date"
                        value={d.date}
                        onChange={(e) => set("dates", form.dates.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))}
                        className="w-44"
                      />
                      <Input
                        label="Seats"
                        type="number"
                        value={d.seatsTotal}
                        onChange={(e) => set("dates", form.dates.map((x, j) => (j === i ? { ...x, seatsTotal: Number(e.target.value) } : x)))}
                        className="w-28"
                      />
                      <Input
                        label="Price override (₹)"
                        type="number"
                        value={d.priceOverride ?? ""}
                        onChange={(e) => set("dates", form.dates.map((x, j) => (j === i ? { ...x, priceOverride: e.target.value ? Number(e.target.value) : null } : x)))}
                        className="w-44"
                      />
                      <button
                        onClick={() => set("dates", form.dates.filter((_, j) => j !== i))}
                        aria-label="Remove date"
                        className="mb-2.5 rounded-full p-2 text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* images */}
              <section className="space-y-4">
                <SectionTitle>Images</SectionTitle>
                <div className="space-y-2">
                  {form.images.map((img, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-xl border border-ink-900/10 bg-white p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="h-12 w-16 rounded-lg object-cover" />
                      <input
                        value={img.url}
                        onChange={(e) => set("images", form.images.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                        className="flex-1 rounded-lg border border-ink-900/10 px-3 py-2 font-mono text-xs outline-none focus:border-gold"
                        aria-label={`Image ${i + 1}`}
                      />
                      <button onClick={() => set("images", form.images.filter((_, j) => j !== i))} aria-label="Remove" className="rounded-full p-2 text-danger hover:bg-danger/10">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" type="button" loading={uploading} onClick={() => fileRef.current?.click()}>
                    <ImagePlus className="h-4 w-4" /> Upload
                  </Button>
                  <Button size="sm" variant="ghost" type="button" onClick={() => set("images", [...form.images, { url: "/images/hero-cinematic.jpg" }])}>
                    <Plus className="h-3.5 w-3.5" /> Add URL
                  </Button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
                </div>
              </section>

              {/* flags */}
              <div className="flex flex-wrap gap-5 rounded-2xl bg-cream-100 p-4">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-ink-800">
                  <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} className="h-4.5 w-4.5 accent-[#C9A45C]" />
                  Published
                </label>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-ink-800">
                  <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} className="h-4.5 w-4.5 accent-[#C9A45C]" />
                  Featured on home
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-ink-900/10 bg-cream/95 px-6 py-4 backdrop-blur">
              <Button variant="ghost" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button onClick={save} loading={busy}>
                {form.id ? "Save changes" : "Create package"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="display border-b border-ink-900/10 pb-2 text-base font-semibold text-ink-900">
      {children}
    </h3>
  );
}

function LinesBox({
  label,
  rows,
  onChange,
}: {
  label: string;
  rows: string[];
  onChange: (rows: string[]) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-[0.7rem] font-bold tracking-widest text-ink-400 uppercase">{label}</p>
      <textarea
        rows={5}
        value={rows.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        className="w-full rounded-xl border border-ink-900/12 bg-white px-4 py-3 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
      />
    </div>
  );
}
