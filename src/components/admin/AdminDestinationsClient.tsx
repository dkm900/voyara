"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, MapPin, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import { cn, formatINR } from "@/lib/utils";

type DestRow = {
  id: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  country: string;
  type: string;
  priceFrom: number;
  featured: boolean;
  published: boolean;
  rating: number;
  reviewCount: number;
  packageCount: number;
  image: string;
};

type EditState =
  | (DestRow & {
      tagline: string;
      latitude: number;
      longitude: number;
      description: string;
      overview: string;
      bestTimeToVisit: string;
      thingsToDo: string[];
      attractions: Array<{ name: string; note?: string }>;
      travelInfo: {
        howToReach: string;
        airport?: string;
        railway?: string;
        localTransport: string;
        language: string;
        currency: string;
      };
      tags: string[];
      images: Array<{ url: string; alt?: string }>;
    })
  | null;

const TYPES = [
  "BEACH", "MOUNTAIN", "HILL_STATION", "HERITAGE", "WILDLIFE",
  "CITY", "ISLAND", "CULTURAL", "ADVENTURE",
];

const blank = (): EditState => ({
  id: "",
  name: "",
  slug: "",
  city: "",
  state: "",
  country: "India",
  type: "BEACH",
  priceFrom: 9999,
  featured: false,
  published: true,
  rating: 0,
  reviewCount: 0,
  packageCount: 0,
  image: "",
  tagline: "",
  latitude: 20,
  longitude: 78,
  description: "",
  overview: "",
  bestTimeToVisit: "",
  thingsToDo: [],
  attractions: [],
  travelInfo: {
    howToReach: "",
    airport: "",
    railway: "",
    localTransport: "",
    language: "Hindi, English",
    currency: "Indian Rupee (₹)",
  },
  tags: [],
  images: [],
});

export function AdminDestinationsClient() {
  const toast = useToast();
  const [items, setItems] = useState<DestRow[] | null>(null);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<EditState>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ items: DestRow[] }>("/api/admin/destinations");
      setItems(res.items);
    } catch (e) {
      toast.error("Couldn't load destinations", errorMessage(e));
      setItems([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const openEdit = async (id: string) => {
    setError(null);
    try {
      const res = await api.get<{ destination: Record<string, unknown> }>(
        `/api/admin/destinations/${id}`,
      );
      const d = res.destination as unknown as NonNullable<EditState>;
      setEditing({
        ...d,
        packageCount: 0,
        thingsToDo: d.thingsToDo ?? [],
        attractions: d.attractions ?? [],
        tags: d.tags ?? [],
        images: d.images ?? [],
        travelInfo: d.travelInfo ?? blank()!.travelInfo,
      });
    } catch (e) {
      toast.error("Couldn't load destination", errorMessage(e));
    }
  };

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      const payload = {
        ...editing,
        images: editing.images.length ? editing.images : [{ url: editing.image || "/images/hero-cinematic.jpg" }],
      };
      if (editing.id) {
        await api.patch(`/api/admin/destinations/${editing.id}`, payload);
        toast.success("Destination updated");
      } else {
        await api.post("/api/admin/destinations", payload);
        toast.success("Destination created");
      }
      setEditing(null);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (d: DestRow) => {
    if (!confirm(`Delete "${d.name}"? This cannot be undone.`)) return;
    try {
      await api.del(`/api/admin/destinations/${d.id}`);
      toast.success("Destination deleted");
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
      setEditing((prev) =>
        prev ? { ...prev, images: [...prev.images, { url: body.data.url }] } : prev,
      );
      toast.success("Image added", body.data.provider === "cloudinary" ? "Stored on Cloudinary" : "Stored locally in /public/uploads");
    } catch (e) {
      toast.error("Upload failed", errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const filtered = (items ?? []).filter((d) =>
    q
      ? [d.name, d.city, d.state, d.country].some((v) =>
          v.toLowerCase().includes(q.toLowerCase()),
        )
      : true,
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-ink-300" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search destinations…"
            className="h-11 w-full rounded-full border border-ink-900/12 bg-white pl-11 pr-4 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
            aria-label="Search destinations"
          />
        </div>
        <span className="text-sm text-ink-400">
          <b className="text-ink-900">{items?.length ?? 0}</b> total
        </span>
        <Button onClick={() => { setEditing(blank()); setError(null); }}>
          <Plus className="h-4 w-4" /> New destination
        </Button>
      </div>

      {items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-44 rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-8 w-8" />}
          title="No destinations found"
          description="Create one, or adjust your search."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => (
            <article
              key={d.id}
              className="overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card"
            >
              <div className="relative h-32">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.image || "/images/hero-cinematic.jpg"}
                  alt={d.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-ink-950/85 to-transparent p-3.5">
                  <div>
                    <p className="text-sm font-bold text-cream">{d.name}</p>
                    <p className="text-[0.65rem] text-cream/70">
                      {d.city}, {d.country}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[0.55rem] font-bold uppercase",
                        d.published ? "bg-success/90 text-white" : "bg-ink-900/80 text-cream",
                      )}
                    >
                      {d.published ? "Live" : "Draft"}
                    </span>
                    {d.featured && (
                      <span className="rounded-full bg-gold px-2.5 py-1 text-[0.55rem] font-bold text-ink-950 uppercase">
                        ★ Featured
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 text-xs text-ink-400">
                <span>
                  {d.type.replace("_", " ")} · from{" "}
                  <b className="text-ink-900">{formatINR(d.priceFrom)}</b>
                </span>
                <span>
                  {d.packageCount} pkg · ★ {d.rating.toFixed(1)} ({d.reviewCount})
                </span>
              </div>
              <div className="flex gap-2 border-t border-ink-900/6 px-4 py-3">
                <Button size="sm" variant="outline" onClick={() => openEdit(d.id)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger"
                  onClick={() => remove(d)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* editor drawer */}
      {editing && (
        <div className="fixed inset-0 z-80 flex justify-end">
          <div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm"
            onClick={() => setEditing(null)}
          />
          <div className="relative flex h-full w-full max-w-3xl flex-col overflow-y-auto bg-cream shadow-luxe">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-900/10 bg-cream/95 px-6 py-4 backdrop-blur">
              <h2 className="display text-xl font-semibold text-ink-900">
                {editing.id ? `Edit ${editing.name}` : "New destination"}
              </h2>
              <button
                onClick={() => setEditing(null)}
                aria-label="Close editor"
                className="rounded-full p-2 text-ink-400 hover:bg-ink-900/8"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-6">
              {error && (
                <div className="rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Name"
                  required
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      name: e.target.value,
                      slug: editing.id ? editing.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
                    })
                  }
                />
                <Input
                  label="Slug"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                  hint="Lowercase letters, numbers and dashes"
                />
                <Input
                  label="Tagline"
                  value={editing.tagline ?? ""}
                  onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                />
                <Select
                  label="Type"
                  value={editing.type}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                  options={TYPES.map((t) => ({ value: t, label: t.replace("_", " ") }))}
                />
                <Input
                  label="City"
                  required
                  value={editing.city}
                  onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                />
                <Input
                  label="State / Region"
                  required
                  value={editing.state}
                  onChange={(e) => setEditing({ ...editing, state: e.target.value })}
                />
                <Input
                  label="Country"
                  required
                  value={editing.country}
                  onChange={(e) => setEditing({ ...editing, country: e.target.value })}
                />
                <Input
                  label="Price from (₹)"
                  type="number"
                  value={editing.priceFrom}
                  onChange={(e) => setEditing({ ...editing, priceFrom: Number(e.target.value) })}
                />
                <Input
                  label="Latitude"
                  type="number"
                  step="any"
                  value={editing.latitude}
                  onChange={(e) => setEditing({ ...editing, latitude: Number(e.target.value) })}
                />
                <Input
                  label="Longitude"
                  type="number"
                  step="any"
                  value={editing.longitude}
                  onChange={(e) => setEditing({ ...editing, longitude: Number(e.target.value) })}
                />
              </div>

              <Textarea
                label="Description"
                required
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
              <Textarea
                label="Overview"
                required
                rows={4}
                value={editing.overview}
                onChange={(e) => setEditing({ ...editing, overview: e.target.value })}
              />
              <Textarea
                label="Best time to visit"
                required
                rows={2}
                value={editing.bestTimeToVisit}
                onChange={(e) => setEditing({ ...editing, bestTimeToVisit: e.target.value })}
              />

              <Lines
                label="Things to do (one per line)"
                rows={editing.thingsToDo}
                onChange={(rows) => setEditing({ ...editing, thingsToDo: rows })}
              />

              <div>
                <p className="mb-2 text-[0.7rem] font-bold tracking-widest text-ink-400 uppercase">
                  Attractions (Name | note, one per line)
                </p>
                <textarea
                  rows={4}
                  value={editing.attractions.map((a) => `${a.name}${a.note ? ` | ${a.note}` : ""}`).join("\n")}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      attractions: e.target.value
                        .split("\n")
                        .filter(Boolean)
                        .map((line) => {
                          const [name, note] = line.split("|").map((s) => s.trim());
                          return { name, note };
                        }),
                    })
                  }
                  className="w-full rounded-xl border border-ink-900/12 bg-white px-4 py-3 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="How to reach"
                  value={editing.travelInfo.howToReach}
                  onChange={(e) =>
                    setEditing({ ...editing, travelInfo: { ...editing.travelInfo, howToReach: e.target.value } })
                  }
                />
                <Input
                  label="Airport"
                  value={editing.travelInfo.airport ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, travelInfo: { ...editing.travelInfo, airport: e.target.value } })
                  }
                />
                <Input
                  label="Railway"
                  value={editing.travelInfo.railway ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, travelInfo: { ...editing.travelInfo, railway: e.target.value } })
                  }
                />
                <Input
                  label="Local transport"
                  value={editing.travelInfo.localTransport}
                  onChange={(e) =>
                    setEditing({ ...editing, travelInfo: { ...editing.travelInfo, localTransport: e.target.value } })
                  }
                />
                <Input
                  label="Languages"
                  value={editing.travelInfo.language}
                  onChange={(e) =>
                    setEditing({ ...editing, travelInfo: { ...editing.travelInfo, language: e.target.value } })
                  }
                />
                <Input
                  label="Currency"
                  value={editing.travelInfo.currency}
                  onChange={(e) =>
                    setEditing({ ...editing, travelInfo: { ...editing.travelInfo, currency: e.target.value } })
                  }
                />
              </div>

              <Input
                label="Tags (comma separated)"
                value={editing.tags.join(", ")}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean),
                  })
                }
              />

              {/* images */}
              <div>
                <p className="mb-2 text-[0.7rem] font-bold tracking-widest text-ink-400 uppercase">
                  Images
                </p>
                <div className="space-y-2">
                  {editing.images.map((img, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-xl border border-ink-900/10 bg-white p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt="" className="h-12 w-16 rounded-lg object-cover" />
                      <input
                        value={img.url}
                        onChange={(e) => {
                          const next = [...editing.images];
                          next[i] = { ...next[i], url: e.target.value };
                          setEditing({ ...editing, images: next });
                        }}
                        className="flex-1 rounded-lg border border-ink-900/10 px-3 py-2 font-mono text-xs outline-none focus:border-gold"
                        aria-label={`Image ${i + 1} URL`}
                      />
                      <button
                        onClick={() =>
                          setEditing({ ...editing, images: editing.images.filter((_, j) => j !== i) })
                        }
                        aria-label="Remove image"
                        className="rounded-full p-2 text-danger hover:bg-danger/10"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    loading={uploading}
                  >
                    <ImagePlus className="h-4 w-4" /> Upload image
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        images: [...editing.images, { url: "/images/hero-cinematic.jpg" }],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add URL
                  </Button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void upload(f);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 rounded-2xl bg-cream-100 p-4">
                <label className="flex items-center gap-2.5 text-sm font-semibold text-ink-800">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                    className="h-4.5 w-4.5 accent-[#C9A45C]"
                  />
                  Published
                </label>
                <label className="flex items-center gap-2.5 text-sm font-semibold text-ink-800">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                    className="h-4.5 w-4.5 accent-[#C9A45C]"
                  />
                  Featured on home
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 flex justify-end gap-3 border-t border-ink-900/10 bg-cream/95 px-6 py-4 backdrop-blur">
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button onClick={save} loading={busy}>
                {editing.id ? "Save changes" : "Create destination"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Lines({
  label,
  rows,
  onChange,
  placeholder,
}: {
  label: string;
  rows: string[];
  onChange: (rows: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <p className="mb-2 text-[0.7rem] font-bold tracking-widest text-ink-400 uppercase">
        {label}
      </p>
      <textarea
        rows={4}
        placeholder={placeholder}
        value={rows.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        className="w-full rounded-xl border border-ink-900/12 bg-white px-4 py-3 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
      />
    </div>
  );
}
