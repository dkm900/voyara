"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Banknote,
  CreditCard,
  Landmark,
  QrCode,
  ShieldCheck,
  TriangleAlert,
  XCircle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { cn, formatINR } from "@/lib/utils";
import type { BookingSummary, PaymentMethod } from "@/types";

type Scenario = "SUCCESS" | "FAILED" | "CANCELLED";

const METHODS: Array<{
  id: PaymentMethod;
  label: string;
  note: string;
  icon: React.ReactNode;
  online: boolean;
}> = [
  {
    id: "UPI",
    label: "UPI (Demo)",
    note: "Any UPI ID — simulated",
    icon: <QrCode className="h-5 w-5" />,
    online: true,
  },
  {
    id: "CARD",
    label: "Credit / Debit Card (Demo)",
    note: "No card details collected",
    icon: <CreditCard className="h-5 w-5" />,
    online: true,
  },
  {
    id: "NET_BANKING",
    label: "Net Banking (Demo)",
    note: "Simulated bank redirect",
    icon: <Landmark className="h-5 w-5" />,
    online: true,
  },
  {
    id: "CASH_ON_ARRIVAL",
    label: "Cash on Arrival (Demo)",
    note: "Pay at the trip start",
    icon: <Banknote className="h-5 w-5" />,
    online: false,
  },
];

/**
 * Demo checkout panel — selects a simulated payment method + outcome
 * scenario, then drives the server-side demo payment API.
 * No credential fields of any kind are rendered.
 */
export function CheckoutPanel({ booking }: { booking: BookingSummary }) {
  const router = useRouter();
  const toast = useToast();

  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [scenario, setScenario] = useState<Scenario>("SUCCESS");
  const [phase, setPhase] = useState<"idle" | "processing" | "failed" | "cancelled">("idle");
  const [error, setError] = useState<string | null>(null);
  const [txId, setTxId] = useState<string | null>(null);

  const selectedMethod = METHODS.find((m) => m.id === method)!;
  const isOnline = selectedMethod.online;

  const pay = async (forcedScenario?: Scenario) => {
    const sc = forcedScenario ?? scenario;
    setPhase("processing");
    setError(null);

    // simulated gateway latency
    await new Promise((r) => setTimeout(r, 1600));

    try {
      const res = await api.post<{
        payment: { transactionId: string; status: string };
        booking: BookingSummary;
        scenario?: string;
      }>("/api/payments", {
        bookingReference: booking.reference,
        method,
        scenario: isOnline ? sc : undefined,
      });

      setTxId(res.payment.transactionId);

      if (res.payment.status === "SUCCESS" || res.payment.status === "PENDING_ON_ARRIVAL") {
        router.push(`/confirmation/${booking.reference}`);
        return;
      }
      if (res.payment.status === "FAILED") {
        setPhase("failed");
        return;
      }
      if (res.payment.status === "CANCELLED") {
        setPhase("cancelled");
        toast.info("Payment cancelled", "Your booking is intact — resume any time.");
        return;
      }
      setPhase("idle");
    } catch (e) {
      setPhase("idle");
      const msg = errorMessage(e);
      setError(msg);
      toast.error("Payment could not be processed", msg);
    }
  };

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-3xl border border-line/10 bg-surface shadow-luxe">
        <div className="flex items-center justify-between border-b border-line/8 bg-night-2/70 px-6 py-4">
          <div>
            <p className="eyebrow text-coral-dark">Payment · demo</p>
            <p className="display text-lg font-semibold text-paper">
              {formatINR(booking.totalAmount)}
            </p>
          </div>
          <span className="rounded-full bg-clay/12 px-3 py-1.5 text-[0.62rem] font-bold tracking-wider text-clay uppercase">
            Simulated only
          </span>
        </div>

        <div className="space-y-6 p-6">
          {/* methods */}
          <div>
            <p className="mb-3 text-[0.68rem] font-bold tracking-widest text-muted uppercase">
              Choose a demo payment method
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setMethod(m.id);
                    setPhase("idle");
                  }}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
                    method === m.id
                      ? "border-coral bg-coral/8 shadow-coral/30"
                      : "border-line/12 hover:border-coral/50",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
                      method === m.id ? "bg-coral text-paper" : "bg-night-2 text-muted",
                    )}
                  >
                    {m.icon}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-paper">{m.label}</span>
                    <span className="block text-xs text-muted">{m.note}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* scenario picker (online methods) */}
          {isOnline && (
            <div className="rounded-2xl border border-dashed border-clay/50 bg-clay/6 p-4">
              <p className="flex items-center gap-2 text-[0.68rem] font-bold tracking-widest text-clay uppercase">
                <TriangleAlert className="h-3.5 w-3.5" /> Demo testing — pick an outcome
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(
                  [
                    { id: "SUCCESS", label: "✓ Successful payment" },
                    { id: "FAILED", label: "✕ Failed payment" },
                    { id: "CANCELLED", label: "⊘ Cancelled payment" },
                  ] as Array<{ id: Scenario; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setScenario(s.id);
                      setPhase("idle");
                    }}
                    className={cn(
                      "rounded-full border px-4 py-2 text-xs font-bold transition",
                      scenario === s.id
                        ? "border-clay bg-clay text-white"
                        : "border-clay/40 text-clay hover:bg-clay/10",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-[0.7rem] leading-relaxed text-muted">
                This selector exists so every outcome can be demonstrated. The
                server independently validates amount, seats and booking state —
                you cannot mark a booking as paid by calling the API directly.
              </p>
            </div>
          )}

          {/* demo credential notice */}
          <div className="flex items-start gap-3 rounded-2xl bg-teal/8 p-4 text-xs leading-relaxed text-paper-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
            <span>
              <b>No real credentials are requested.</b> We never show fields for
              card numbers, CVV, UPI PINs or banking passwords — and we never
              store anything of the sort.
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
              {error}
            </div>
          )}

          <AnimatePresence mode="wait">
            {phase === "failed" && (
              <motion.div
                key="failed"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-danger/35 bg-danger/8 p-5"
              >
                <p className="flex items-center gap-2 font-bold text-danger">
                  <XCircle className="h-5 w-5" /> Payment failed (demo)
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-paper-2">
                  The simulated transaction was declined. Your booking{" "}
                  <b>{booking.reference}</b> and its seats are still held — pick
                  another scenario and try again.
                </p>
                <p className="mt-2 font-mono text-xs text-muted">
                  {txId && `Last attempt: ${txId}`}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setPhase("idle")}>
                    Retry payment
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setScenario("SUCCESS");
                      void pay("SUCCESS");
                    }}
                  >
                    Retry as successful
                  </Button>
                </div>
              </motion.div>
            )}

            {phase === "cancelled" && (
              <motion.div
                key="cancelled"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl border border-line/20 bg-night-2 p-5"
              >
                <p className="flex items-center gap-2 font-bold text-paper">
                  <TriangleAlert className="h-5 w-5 text-clay" /> Payment cancelled
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-paper-2">
                  You cancelled before completing the demo payment. Nothing was
                  charged — your booking stays pending until you&apos;re ready.
                </p>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" onClick={() => setPhase("idle")}>
                    Back to payment
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => router.push(`/dashboard/bookings`)}
                  >
                    View my bookings
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* actions */}
          <div className="space-y-3">
            <Button
              size="lg"
              className="w-full"
              loading={phase === "processing"}
              disabled={phase === "processing"}
              onClick={() => void pay()}
            >
              {phase === "processing"
                ? "Processing demo payment…"
                : method === "CASH_ON_ARRIVAL"
                  ? "Confirm with Cash on Arrival"
                  : `Pay ${formatINR(booking.totalAmount)} (Demo)`}
              {phase !== "processing" && <ArrowRight className="h-4 w-4" />}
            </Button>

            {isOnline && phase === "idle" && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => void pay("CANCELLED")}
              >
                Cancel this payment
              </Button>
            )}
          </div>

          <p className="text-center text-[0.65rem] leading-relaxed text-muted">
            By continuing you agree this is a demonstration. No real money is
            transferred and no payment gateway is contacted.
          </p>
        </div>
      </div>

      {/* processing overlay */}
      <AnimatePresence>
        {phase === "processing" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 grid place-items-center rounded-3xl bg-night/85 backdrop-blur-sm"
          >
            <div className="text-center">
              <span className="relative mx-auto block h-20 w-20">
                <span className="absolute inset-0 rounded-full border-4 border-coral/25" />
                <span className="absolute inset-0 animate-spin-slow rounded-full border-4 border-transparent border-t-coral" />
                <span className="absolute inset-0 grid place-items-center">
                  <CheckCircle2 className="h-7 w-7 text-coral-dark" />
                </span>
              </span>
              <p className="display mt-5 text-lg font-semibold text-paper">
                Contacting demo gateway…
              </p>
              <p className="mt-1 text-xs text-muted">
                Validating amount · locking booking · issuing test receipt
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
