"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Download } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { BookingSummary, PaymentStatus } from "@/types";
import { useRefreshOnVisible } from "@/lib/use-refresh";

const tone: Record<PaymentStatus, string> = {
  PENDING: "bg-clay/12 text-clay",
  SUCCESS: "bg-success/12 text-success",
  FAILED: "bg-danger/12 text-danger",
  CANCELLED: "bg-surface/8 text-muted",
  PENDING_ON_ARRIVAL: "bg-teal/12 text-teal",
};

/** Payment history derived from the user's bookings + their latest payment. */
export function PaymentsClient() {
  const toast = useToast();
  const [bookings, setBookings] = useState<BookingSummary[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useRefreshOnVisible(() => setRefreshKey((k) => k + 1));

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<{ items: BookingSummary[] }>("/api/bookings");
        setBookings(res.items);
      } catch (e) {
        toast.error("Couldn't load payments", errorMessage(e));
        setBookings([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const rows = (bookings ?? []).filter((b) => b.payment || b.paymentStatus !== "PENDING");
  const succeeded = rows.reduce(
    (s, b) =>
      b.paymentStatus === "SUCCESS" || b.paymentStatus === "PENDING_ON_ARRIVAL"
        ? s + b.totalAmount
        : s,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        <div className="rounded-3xl border border-line/8 bg-surface p-5">
          <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
            Successful (demo)
          </p>
          <p className="display mt-2 text-2xl font-semibold text-success">
            {formatINR(succeeded)}
          </p>
        </div>
        <div className="rounded-3xl border border-line/8 bg-surface p-5">
          <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
            Transactions
          </p>
          <p className="display mt-2 text-2xl font-semibold text-paper">
            {rows.filter((r) => r.payment).length}
          </p>
        </div>
        <div className="col-span-2 rounded-3xl border border-clay/30 bg-clay/8 p-5 text-xs leading-relaxed text-paper-2 xl:col-span-1">
          All figures are <b>demo values</b> — this platform never processes
          real money.
        </div>
      </div>

      {bookings === null ? (
        <Skeleton className="h-64 rounded-3xl" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-8 w-8" />}
          title="No payment activity yet"
          description="Payments and their statuses will appear here once you complete a demo checkout."
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line/8 bg-surface shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead>
                <tr className="border-b border-line/8 bg-night-2/70 text-[0.62rem] font-bold tracking-widest text-muted uppercase">
                  <th className="px-5 py-3.5">Transaction</th>
                  <th className="px-5 py-3.5">Booking</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-b border-line/6 last:border-0 hover:bg-night-2/50">
                    <td className="px-5 py-4 font-mono text-xs text-paper-2">
                      {b.payment?.transactionId ?? "—"}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/packages/${b.package.slug}`}
                        className="font-semibold text-paper hover:text-coral-dark"
                      >
                        {b.package.name}
                      </Link>
                      <span className="block font-mono text-[0.65rem] text-muted">
                        {b.reference}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-paper-2">
                      {b.payment?.method.replace("_", " ") ?? "—"}
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {formatDate(b.payment?.createdAt ?? b.createdAt)}
                    </td>
                    <td className="px-5 py-4 font-bold text-paper">
                      {formatINR(b.payment?.amount ?? b.totalAmount)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[0.6rem] font-bold tracking-wider uppercase",
                          tone[b.paymentStatus],
                        )}
                      >
                        {b.paymentStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <a
                        href={`/api/bookings/${b.reference}/pdf`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line/15 px-3 py-1.5 text-xs font-bold text-paper-2 transition hover:bg-surface hover:text-paper"
                      >
                        <Download className="h-3 w-3" /> PDF
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
