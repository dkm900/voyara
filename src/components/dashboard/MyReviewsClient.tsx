"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareText, Pencil, Star, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea, Input } from "@/components/ui/Field";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import { StarInput } from "@/components/ui/StarRating";
import { cn, formatDate } from "@/lib/utils";
import { useRefreshOnVisible } from "@/lib/use-refresh";

type MyReview = {
  id: string;
  rating: number;
  title?: string | null;
  comment: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  isSample: boolean;
  createdAt: string;
  target: string;
  targetSlug: string;
  targetType: "package" | "destination";
};

const tone = {
  PENDING: "bg-clay/12 text-clay",
  APPROVED: "bg-success/12 text-success",
  REJECTED: "bg-danger/12 text-danger",
};

export function MyReviewsClient() {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<MyReview[] | null>(null);
  const [editing, setEditing] = useState<MyReview | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await api.get<{ items: MyReview[] }>("/api/reviews");
      setItems(res.items);
    } catch (e) {
      const msg = errorMessage(e);
      if (msg.toLowerCase().includes("sign in")) {
        router.push("/login?next=/dashboard/reviews");
        return;
      }
      setItems([]);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useRefreshOnVisible(() => void load());

  const openEdit = (r: MyReview) => {
    setEditing(r);
    setRating(r.rating);
    setTitle(r.title ?? "");
    setComment(r.comment);
  };

  const save = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await api.patch(`/api/reviews/${editing.id}`, { rating, title, comment });
      toast.success("Review updated", "It's back in the moderation queue.");
      setEditing(null);
      await load();
    } catch (e) {
      toast.error("Couldn't update", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: MyReview) => {
    setBusy(true);
    try {
      await api.del(`/api/reviews/${r.id}`);
      toast.success("Review removed");
      await load();
    } catch (e) {
      toast.error("Couldn't delete", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (items === null) return <Skeleton className="h-64 rounded-3xl" />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquareText className="h-8 w-8" />}
        title="You haven't reviewed anything yet"
        description="After a confirmed trip you can rate it from the package page — reviews appear once moderated."
      />
    );
  }

  return (
    <>
      <div className="space-y-4">
        {items.map((r) => (
          <article key={r.id} className="rounded-3xl border border-line/8 bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={cn("h-4 w-4", s <= r.rating ? "text-coral" : "text-sand-dark")}
                      fill="currentColor"
                      strokeWidth={0}
                    />
                  ))}
                </span>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-[0.6rem] font-bold tracking-wider uppercase",
                    tone[r.status],
                  )}
                >
                  {r.status}
                </span>
                {r.isSample && (
                  <span className="rounded-full bg-night-2 px-3 py-1 text-[0.6rem] font-bold text-muted uppercase">
                    Sample
                  </span>
                )}
              </div>
              <span className="text-xs text-muted">{formatDate(r.createdAt)}</span>
            </div>
            <h3 className="mt-2.5 text-sm font-bold text-paper">{r.target}</h3>
            {r.title && <p className="mt-1 text-sm font-semibold text-paper-2">{r.title}</p>}
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{r.comment}</p>
            {!r.isSample && (
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openEdit(r)}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger"
                  onClick={() => remove(r)}
                  disabled={busy}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            )}
          </article>
        ))}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit your review">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-[0.7rem] font-bold tracking-widest text-muted uppercase">
              Rating
            </p>
            <StarInput value={rating} onChange={setRating} />
          </div>
          <Input
            label="Headline"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
          />
          <Textarea
            label="Review"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            minLength={10}
            maxLength={1200}
            required
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={save}>
              Save changes
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
