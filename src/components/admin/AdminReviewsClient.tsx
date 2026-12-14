"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Star, Trash2, X } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { StarRating } from "@/components/ui/StarRating";
import { Badge, EmptyState, Skeleton } from "@/components/ui/Card";

type ReviewRow = {
  id: string;
  rating: number;
  title: string;
  body: string;
  published: boolean;
  isSample: boolean;
  authorName: string;
  packageName: string;
  destinationName: string;
  tripDate: string | null;
  createdAt: string;
};

export function AdminReviewsClient() {
  const toast = useToast();
  const [items, setItems] = useState<ReviewRow[] | null>(null);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ items: ReviewRow[] }>("/api/admin/reviews");
      setItems(res.items);
    } catch (e) {
      toast.error("Couldn't load reviews", errorMessage(e));
      setItems([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (r: ReviewRow) => {
    if (!confirm(`Delete ${r.authorName}'s review?`)) return;
    try {
      await api.del(`/api/admin/reviews/${r.id}`);
      toast.success("Review deleted");
      await load();
    } catch (e) {
      toast.error("Couldn't delete", errorMessage(e));
    }
  };

  const filtered = (items ?? []).filter((r) =>
    q
      ? [r.authorName, r.packageName, r.destinationName, r.title].some((v) =>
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
            placeholder="Search reviews…"
            className="h-11 w-full rounded-full border border-ink-900/12 bg-white pl-11 pr-4 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
            aria-label="Search reviews"
          />
        </div>
        <span className="text-sm text-ink-400">
          <b className="text-ink-900">{items?.length ?? 0}</b> reviews
        </span>
      </div>

      {items === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Star className="h-8 w-8" />}
          title="No reviews found"
          description="Reviews submitted by travellers will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <article key={r.id} className="rounded-3xl border border-ink-900/8 bg-white p-5 shadow-card">
              <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-ink-900">{r.authorName}</span>
                <StarRating rating={r.rating} size={13} showValue count={undefined} />
                <span className="text-xs text-ink-400">
                  {r.tripDate
                    ? `trip ${new Date(r.tripDate).toLocaleDateString("en-IN")}`
                    : "package review"}
                </span>
                <span className="text-xs text-ink-300">·</span>
                <span className="text-xs text-ink-400">
                  {r.packageName} · {r.destinationName}
                </span>
                <div className="ml-auto flex items-center gap-2">
                  {r.isSample && <Badge tone="gold">Sample</Badge>}
                  <Badge tone={r.published ? "success" : "muted"}>
                    {r.published ? "Published" : "Hidden"}
                  </Badge>
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => remove(r)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <p className="text-sm font-semibold text-ink-800">{r.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-500">{r.body}</p>
              <p className="mt-2.5 text-[0.68rem] text-ink-400">
                Trip date {r.tripDate ? new Date(r.tripDate).toLocaleDateString("en-IN") : "—"} · posted{" "}
                {new Date(r.createdAt).toLocaleDateString("en-IN")}
              </p>
            </article>
          ))}
        </div>
      )}
      <p className="mt-4 flex items-center gap-2 text-xs text-ink-400">
        <X className="h-3.5 w-3.5" /> Seeded reviews are flagged <b>Sample</b> and labelled publicly
        on the site. Deleting removes them permanently.
      </p>
    </div>
  );
}
