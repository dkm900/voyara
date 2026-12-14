"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarRange,
  CheckCircle2,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, Skeleton } from "@/components/ui/Card";
import { cn, formatDate, formatINR, timeAgo } from "@/lib/utils";

type Row = {
  id: string;
  reference: string;
  customer: string;
  email: string;
  package: string;
  date: string;
  travellers: number;
  amount: number;
  status: string;
  paymentStatus: string;
  cancellationRequested: boolean;
  cancellationReason: string | null;
  transactionId: string | null;
  createdAt: string;
};

type Detail = {
  booking: {
    id: string;
    reference: string;
    status: string;
    paymentStatus: string;
    adults: number;
    children: number;
    basePrice: number;
    taxAmount: number;
    discountAmount: number;
    totalAmount: number;
    specialRequests: string | null;
    cancellationReason: string | null;
    notes: string | null;
    cancellationRequested: boolean;
    createdAt: string;
    user: { id: string; name: string; email: string; phone: string | null; role: string };
    package: { name: string; slug: string; durationDays: number };
    travelDate: { date: string };
    travellers: Array<{ type: string; name: string; age: number; gender: string | null }>;
    payments: Array<{
      transactionId: string;
      amount: number;
      method: string;
      status: string;
      failureReason: string | null;
      createdAt: string;
    }>;
  };
};

const STATUSES = ["ALL", "PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REJECTED"];
const PAYMENTS = ["ALL", "PENDING", "SUCCESS", "FAILED", "CANCELLED", "PENDING_ON_ARRIVAL"];

export function AdminBookingsClient() {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [payment, setPayment] = useState("ALL");
  const [items, setItems] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ q, status, payment, page: String(page) });
      const res = await api.get<{
        items: Row[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/admin/bookings?${p}`);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch (e) {
      toast.error("Couldn't load bookings", errorMessage(e));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [q, status, payment, page, toast]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void load(), q ? 350 : 0);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [load, q]);

  const openDetail = async (id: string) => {
    try {
      const res = await api.get<Detail>(`/api/admin/bookings/${id}`);
      setDetail(res);
    } catch (e) {
      toast.error("Couldn't load booking", errorMessage(e));
    }
  };

  const update = async (
    id: string,
    data: { status?: string; cancellationRequested?: boolean; notes?: string },
    successMsg: string,
  ) => {
    setBusy(true);
    try {
      await api.patch(`/api/admin/bookings/${id}`, data);
      toast.success(successMsg);
      setDetail(null);
      await load();
    } catch (e) {
      toast.error("Update failed", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {/* toolbar */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-ink-300" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference, customer, email, package…"
            className="h-11 w-full rounded-full border border-ink-900/12 bg-white pl-11 pr-4 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
            aria-label="Search bookings"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-11 cursor-pointer rounded-full border border-ink-900/12 bg-white px-4 text-sm font-semibold outline-none focus:border-gold"
          aria-label="Filter by status"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All statuses" : s}
            </option>
          ))}
        </select>
        <select
          value={payment}
          onChange={(e) => {
            setPayment(e.target.value);
            setPage(1);
          }}
          className="h-11 cursor-pointer rounded-full border border-ink-900/12 bg-white px-4 text-sm font-semibold outline-none focus:border-gold"
          aria-label="Filter by payment"
        >
          {PAYMENTS.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All payments" : s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <span className="text-sm text-ink-400">
          <b className="text-ink-900">{total}</b> bookings
        </span>
      </div>

      {/* table */}
      <div className="overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card">
        {loading && !items ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 rounded-xl" />
            ))}
          </div>
        ) : items && items.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[64rem] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-900/8 bg-cream-100/70 text-[0.6rem] font-bold tracking-widest text-ink-400 uppercase">
                  <th className="px-5 py-3.5">Reference</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Pax</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Booking</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr
                    key={b.id}
                    className="border-b border-ink-900/6 last:border-0 hover:bg-cream-100/50"
                  >
                    <td className="px-5 py-4">
                      <span className="block font-mono text-xs font-bold text-ink-900">
                        {b.reference}
                      </span>
                      <span className="text-[0.65rem] text-ink-400">{timeAgo(b.createdAt)}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="block font-semibold text-ink-900">{b.customer}</span>
                      <span className="block text-[0.65rem] text-ink-400">{b.email}</span>
                    </td>
                    <td className="max-w-48 truncate px-5 py-4 text-ink-800">{b.package}</td>
                    <td className="px-5 py-4 text-ink-800">{formatDate(b.date)}</td>
                    <td className="px-5 py-4 text-ink-800">{b.travellers}</td>
                    <td className="px-5 py-4 font-bold text-ink-900">{formatINR(b.amount)}</td>
                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[0.58rem] font-bold uppercase",
                          b.status === "CONFIRMED"
                            ? "bg-success/12 text-success"
                            : b.status === "PENDING"
                              ? "bg-clay/12 text-clay"
                              : b.status === "CANCELLED"
                                ? "bg-ink-900/8 text-ink-400"
                                : b.status === "COMPLETED"
                                  ? "bg-teal/12 text-teal"
                                  : "bg-danger/12 text-danger",
                        )}
                      >
                        {b.status}
                      </span>
                      {b.cancellationRequested && (
                        <span className="mt-1 block text-[0.6rem] font-bold text-clay uppercase">
                          Cancel requested
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-[0.58rem] font-bold uppercase",
                          b.paymentStatus === "SUCCESS"
                            ? "bg-success/12 text-success"
                            : b.paymentStatus === "PENDING_ON_ARRIVAL"
                              ? "bg-teal/12 text-teal"
                              : b.paymentStatus === "FAILED"
                                ? "bg-danger/12 text-danger"
                                : "bg-ink-900/8 text-ink-400",
                        )}
                      >
                        {b.paymentStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button size="sm" variant="outline" onClick={() => openDetail(b.id)}>
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<CalendarRange className="h-8 w-8" />}
            title="No bookings match"
            description="Adjust the search or filters to find what you're looking for."
          />
        )}
      </div>

      {/* pagination */}
      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-ink-400">
            Page <b className="text-ink-900">{page}</b> of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {/* detail modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `Booking ${detail.booking.reference}` : ""}
        width="max-w-2xl"
      >
        {detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <Info label="Status" value={detail.booking.status} />
              <Info label="Payment" value={detail.booking.paymentStatus.replace(/_/g, " ")} />
              <Info label="Amount" value={formatINR(detail.booking.totalAmount)} />
              <Info label="Customer" value={detail.booking.user.name} />
              <Info label="Email" value={detail.booking.user.email} />
              <Info label="Departure" value={formatDate(detail.booking.travelDate.date)} />
            </div>

            <div className="rounded-2xl bg-cream-100 p-4 text-sm">
              <p className="mb-2 text-[0.62rem] font-bold tracking-widest text-ink-400 uppercase">
                Price breakdown (server-computed)
              </p>
              <div className="flex flex-wrap gap-x-8 gap-y-1 text-ink-800">
                <span>Base: <b>{formatINR(detail.booking.basePrice)}</b></span>
                <span>Tax: <b>{formatINR(detail.booking.taxAmount)}</b></span>
                <span>Discount: <b>{formatINR(detail.booking.discountAmount)}</b></span>
              </div>
            </div>

            <div className="rounded-2xl bg-cream-100 p-4 text-sm">
              <p className="mb-2 text-[0.62rem] font-bold tracking-widest text-ink-400 uppercase">
                Travellers ({detail.booking.adults}A / {detail.booking.children}C)
              </p>
              <ul className="space-y-1 text-ink-800">
                {detail.booking.travellers.map((t, i) => (
                  <li key={i} className="flex justify-between">
                    <span>{t.name}</span>
                    <span className="text-ink-400">
                      {t.age} yrs · {t.type.toLowerCase()}
                    </span>
                  </li>
                ))}
              </ul>
              {detail.booking.specialRequests && (
                <p className="mt-2 border-t border-ink-900/8 pt-2 text-xs text-ink-400">
                  Requests: {detail.booking.specialRequests}
                </p>
              )}
            </div>

            {detail.booking.payments.length > 0 && (
              <div className="rounded-2xl bg-ink-900 p-4 text-sm text-cream">
                <p className="mb-2 text-[0.62rem] font-bold tracking-widest text-ink-400 uppercase">
                  Demo transactions
                </p>
                {detail.booking.payments.map((p) => (
                  <div
                    key={p.transactionId}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 py-2 last:border-0"
                  >
                    <span className="font-mono text-xs">{p.transactionId}</span>
                    <span className="text-xs text-ink-300">
                      {p.method.replace("_", " ")} · {formatINR(p.amount)}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[0.58rem] font-bold uppercase",
                        p.status === "SUCCESS"
                          ? "bg-success/20 text-success"
                          : p.status === "FAILED"
                            ? "bg-danger/20 text-danger"
                            : "bg-white/10 text-ink-300",
                      )}
                    >
                      {p.status.replace(/_/g, " ")}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {detail.booking.cancellationRequested && (
              <div className="rounded-2xl border border-clay/40 bg-clay/10 p-4 text-sm">
                <p className="font-bold text-clay">Cancellation requested</p>
                <p className="mt-1 text-ink-800">
                  {detail.booking.cancellationReason ?? "No reason provided."}
                </p>
              </div>
            )}

            {/* actions */}
            <div className="flex flex-wrap gap-2 border-t border-ink-900/8 pt-5">
              {detail.booking.status === "PENDING" && (
                <>
                  <Button
                    size="sm"
                    loading={busy}
                    onClick={() =>
                      update(detail.booking.id, { status: "CONFIRMED" }, "Marked confirmed")
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" /> Mark confirmed
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={busy}
                    onClick={() =>
                      update(detail.booking.id, { status: "CANCELLED" }, "Booking cancelled")
                    }
                  >
                    <XCircle className="h-4 w-4" /> Cancel & release seats
                  </Button>
                </>
              )}
              {detail.booking.status === "CONFIRMED" && (
                <>
                  <Button
                    size="sm"
                    loading={busy}
                    onClick={() =>
                      update(detail.booking.id, { status: "COMPLETED" }, "Marked completed")
                    }
                  >
                    Mark trip completed
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={busy}
                    onClick={() =>
                      update(detail.booking.id, { status: "CANCELLED" }, "Booking cancelled")
                    }
                  >
                    Cancel booking
                  </Button>
                </>
              )}
              {detail.booking.cancellationRequested && (
                <Button
                  size="sm"
                  variant="outline"
                  loading={busy}
                  onClick={() =>
                    update(
                      detail.booking.id,
                      { cancellationRequested: false },
                      "Request dismissed",
                    )
                  }
                >
                  Dismiss request
                </Button>
              )}
              {["CANCELLED", "REJECTED"].includes(detail.booking.status) && (
                <span className="inline-flex items-center gap-1.5 px-2 text-xs text-ink-400">
                  <X className="h-3.5 w-3.5" /> Seats already released
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[0.6rem] font-bold tracking-widest text-ink-300 uppercase">{label}</p>
      <p className="mt-0.5 font-semibold text-ink-900">{value}</p>
    </div>
  );
}
