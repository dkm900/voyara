"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarRange,
  Download,
  MapPin,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Field";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { BookingSummary, BookingStatus } from "@/types";
import { useRefreshOnVisible } from "@/lib/use-refresh";

const TABS: Array<{ id: BookingStatus | "ALL"; label: string }> = [
  { id: "ALL", label: "All" },
  { id: "CONFIRMED", label: "Upcoming" },
  { id: "PENDING", label: "Awaiting payment" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CANCELLED", label: "Cancelled" },
];

const tone: Record<BookingStatus, string> = {
  PENDING: "bg-clay/12 text-clay",
  CONFIRMED: "bg-success/12 text-success",
  CANCELLED: "bg-surface/8 text-muted",
  COMPLETED: "bg-teal/12 text-teal",
  REJECTED: "bg-danger/12 text-danger",
};

export function BookingsClient() {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState<BookingSummary[] | null>(null);
  const [tab, setTab] = useState<BookingStatus | "ALL">("ALL");
  const [cancelTarget, setCancelTarget] = useState<BookingSummary | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await api.get<{ items: BookingSummary[] }>("/api/bookings");
      setItems(res.items);
    } catch (e) {
      toast.error("Couldn't load bookings", errorMessage(e));
      setItems([]);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useRefreshOnVisible(() => void load());

  const act = async (b: BookingSummary, action: "CANCEL" | "REQUEST_CANCEL") => {
    setBusy(true);
    try {
      await api.patch(`/api/bookings/${b.reference}`, {
        action,
        reason: reason || undefined,
      });
      toast.success(
        action === "CANCEL" ? "Booking cancelled" : "Cancellation requested",
        action === "CANCEL"
          ? "Seats have been released."
          : "Our team will process it shortly (demo).",
      );
      setCancelTarget(null);
      setReason("");
      await load();
      router.refresh();
    } catch (e) {
      toast.error("Couldn't update booking", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const filtered = (items ?? []).filter((b) => tab === "ALL" || b.status === tab);

  return (
    <div>
      {/* tabs */}
      <div className="mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-line/8 bg-surface p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "relative shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold tracking-wide transition",
              tab === t.id ? "text-paper" : "text-muted hover:text-paper",
            )}
          >
            {tab === t.id && (
              <motion.span
                layoutId="booking-tab"
                className="absolute inset-0 -z-10 rounded-xl bg-surface"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            {t.label}
            <span className="ml-1.5 opacity-60">
              {(items ?? []).filter((b) => t.id === "ALL" || b.status === t.id).length}
            </span>
          </button>
        ))}
      </div>

      {items === null ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-40 rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="h-8 w-8" />}
          title={tab === "ALL" ? "No bookings yet" : "Nothing in this tab"}
          description={
            tab === "ALL"
              ? "When you book a trip it will appear here with its status, documents and actions."
              : "Bookings will move here as their status changes."
          }
          action={
            <Button size="sm" onClick={() => router.push("/explore")}>
              Find a trip <ArrowRight className="h-4 w-4" />
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {filtered.map((b) => (
              <motion.article
                key={b.id}
                layout
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-3xl border border-line/8 bg-surface shadow-card"
              >
                <div className="flex flex-wrap items-center gap-5 p-5">
                  <Link
                    href={`/packages/${b.package.slug}`}
                    className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={b.package.image}
                      alt={b.package.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[0.6rem] font-bold tracking-wider uppercase",
                          tone[b.status],
                        )}
                      >
                        {b.status}
                      </span>
                      <span className="font-mono text-xs text-muted">{b.reference}</span>
                      {b.cancellationRequested && (
                        <span className="rounded-full bg-clay/12 px-3 py-1 text-[0.6rem] font-bold text-clay uppercase">
                          Cancellation requested
                        </span>
                      )}
                    </div>
                    <h3 className="display mt-1.5 truncate text-lg font-semibold text-paper">
                      {b.package.name}
                    </h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-coral-dark" />
                        {b.package.destinationName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarRange className="h-3.5 w-3.5 text-coral-dark" />
                        {formatDate(b.travelDate.date)}
                      </span>
                      <span>
                        {b.adults + b.children} traveller
                        {b.adults + b.children > 1 ? "s" : ""}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-[0.6rem] font-bold tracking-widest text-muted uppercase">
                      Total
                    </p>
                    <p className="text-lg font-bold text-paper">
                      {formatINR(b.totalAmount)}
                    </p>
                    <p className="text-[0.65rem] text-muted">
                      {b.paymentStatus.replace(/_/g, " ")}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-line/6 bg-night-2/60 px-5 py-3.5">
                  {b.status === "CONFIRMED" && (
                    <Link
                      href={`/confirmation/${b.reference}`}
                      className="rounded-full bg-surface px-4 py-2 text-xs font-bold text-paper transition hover:bg-coral hover:text-paper"
                    >
                      View confirmation
                    </Link>
                  )}
                  {b.status === "PENDING" && (
                    <Link
                      href={`/checkout/${b.reference}`}
                      className="rounded-full bg-coral px-4 py-2 text-xs font-bold text-paper transition hover:bg-coral-light"
                    >
                      Complete payment
                    </Link>
                  )}
                  <a
                    href={`/api/bookings/${b.reference}/pdf`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line/20 px-4 py-2 text-xs font-bold text-paper-2 transition hover:bg-surface hover:text-paper"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </a>
                  {b.status === "PENDING" && (
                    <button
                      onClick={() => setCancelTarget(b)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-danger/40 px-4 py-2 text-xs font-bold text-danger transition hover:bg-danger hover:text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                  {b.status === "CONFIRMED" && !b.cancellationRequested && (
                    <button
                      onClick={() => setCancelTarget(b)}
                      className="rounded-full px-4 py-2 text-xs font-bold text-muted transition hover:text-danger"
                    >
                      Request cancellation
                    </button>
                  )}
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* cancel modal */}
      <Modal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title={
          cancelTarget?.status === "PENDING"
            ? "Cancel this booking?"
            : "Request cancellation"
        }
      >
        <p className="text-sm leading-relaxed text-paper-2">
          {cancelTarget?.status === "PENDING"
            ? "Your unpaid booking will be cancelled immediately and its seats released. You can always book again later."
            : "A confirmed booking needs admin approval to cancel (demo policy). Tell us why and we'll pass it on."}
        </p>
        <div className="mt-5">
          <Textarea
            label="Reason (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Schedule changed, flight cancelled…"
            maxLength={300}
          />
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setCancelTarget(null)} disabled={busy}>
            Keep booking
          </Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={() =>
              cancelTarget &&
              act(cancelTarget, cancelTarget.status === "PENDING" ? "CANCEL" : "REQUEST_CANCEL")
            }
          >
            {cancelTarget?.status === "PENDING" ? "Cancel booking" : "Send request"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
