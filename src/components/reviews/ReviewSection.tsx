"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { PenLine, Star, ShieldCheck, MessageSquareText } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StarInput } from "@/components/ui/StarRating";
import { Textarea, Input } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/Card";
import { formatDate } from "@/lib/utils";

export type ReviewItem = {
  id: string;
  rating: number;
  title?: string | null;
  comment: string;
  isSample: boolean;
  createdAt: string;
  author: string;
};

/**
 * Review list + submission modal.
 * Eligibility is enforced server-side (confirmed/completed booking required);
 * the UI surfaces that rule clearly.
 */
export function ReviewSection({
  reviews,
  packageSlug,
  destinationSlug,
}: {
  reviews: ReviewItem[];
  packageSlug?: string;
  destinationSlug?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post("/api/reviews", {
        packageSlug,
        destinationSlug,
        rating,
        title: title || undefined,
        comment,
      });
      toast.success("Review submitted", "It will appear once a moderator approves it.");
      setOpen(false);
      setTitle("");
      setComment("");
      setRating(5);
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      if (msg.toLowerCase().includes("sign in")) {
        toast.info("Sign in required", "Only logged-in travellers can review.");
        router.push("/login");
      }
    } finally {
      setBusy(false);
    }
  };

  const avg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="mt-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-surface px-5 py-3 text-center text-paper">
            <p className="text-2xl font-bold text-coral-light">
              {avg ? avg.toFixed(1) : "—"}
            </p>
            <div className="mt-0.5 flex justify-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={s <= Math.round(avg) ? "h-3 w-3 text-coral" : "h-3 w-3 text-paper-2"}
                  fill="currentColor"
                  strokeWidth={0}
                />
              ))}
            </div>
          </div>
          <p className="text-sm text-muted">
            <b className="text-paper">{reviews.length}</b> review
            {reviews.length === 1 ? "" : "s"}
            <br />
            <span className="text-xs">Sample reviews are labelled.</span>
          </p>
        </div>

        <Button size="sm" onClick={() => setOpen(true)} variant="dark">
          <PenLine className="h-4 w-4" /> Write a review
        </Button>
      </div>

      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-8 w-8" />}
          title="No reviews yet"
          description="Be the first traveller to share what this trip was really like."
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              Write the first review
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((r, i) => (
            <motion.figure
              key={r.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: Math.min(i, 4) * 0.06 }}
              className="rounded-3xl border border-line/8 bg-surface p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-coral/20 text-sm font-bold text-coral-dark">
                    {r.author.charAt(0)}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-paper">{r.author}</p>
                    <p className="text-xs text-muted">{formatDate(r.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {r.isSample && (
                    <span className="rounded-full bg-night-2 px-2.5 py-1 text-[0.6rem] font-bold tracking-wider text-muted uppercase">
                      Sample
                    </span>
                  )}
                  <span className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={s <= r.rating ? "h-3.5 w-3.5 text-coral" : "h-3.5 w-3.5 text-sand-dark"}
                        fill="currentColor"
                        strokeWidth={0}
                      />
                    ))}
                  </span>
                </div>
              </div>
              {r.title && (
                <p className="mt-3 text-sm font-bold text-paper">{r.title}</p>
              )}
              <blockquote className="mt-1.5 text-sm leading-relaxed text-paper-2">
                {r.comment}
              </blockquote>
            </motion.figure>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Write a review">
        <form onSubmit={submit} className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl bg-night-2 p-4 text-xs leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
            Reviews are open to travellers with a confirmed or completed booking
            for this trip. One review per booking — submissions enter a
            moderation queue.
          </div>

          <div>
            <p className="mb-2 text-[0.7rem] font-bold tracking-widest text-muted uppercase">
              Your rating
            </p>
            <StarInput value={rating} onChange={setRating} />
          </div>

          <Input
            label="Headline (optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Everything we hoped for"
            maxLength={120}
          />

          <Textarea
            label="Your review"
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What did you love? What would you tell the next traveller?"
            minLength={10}
            maxLength={1200}
            error={error ?? undefined}
          />

          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Submit review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
