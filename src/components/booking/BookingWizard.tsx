"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Minus,
  Plus,
  Tag,
  Ticket,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type { TravelDateDto } from "@/types";

const TAX_RATE = 0.12;

type Props = {
  pkg: {
    slug: string;
    name: string;
    pricePerPerson: number;
    childPrice?: number | null;
    minTravellers: number;
    maxTravellers?: number | null;
    image: string;
    durationDays: number;
    destinationName: string;
    dates: TravelDateDto[];
  };
  initial: { dateId: string; adults: number; children: number };
  userName: string;
  userEmail: string;
  userPhone: string;
};

type Traveller = { name: string; age: string; gender: string };

const STEPS = ["Trip", "Travellers", "Review"];

export function BookingWizard({ pkg, initial, userName, userEmail, userPhone }: Props) {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [dateId, setDateId] = useState(initial.dateId);
  const [adults, setAdults] = useState(initial.adults);
  const [children, setChildren] = useState(initial.children);
  const [travellers, setTravellers] = useState<Traveller[]>([]);
  const [special, setSpecial] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{
    code: string;
    discount: number;
    description: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const totalPax = adults + children;
  const selected = pkg.dates.find((d) => d.id === dateId);
  const perChild = pkg.childPrice ?? Math.round(pkg.pricePerPerson * 0.5);

  const base = adults * pkg.pricePerPerson + children * perChild;
  const tax = Math.round(base * TAX_RATE);
  const discount = coupon?.discount ?? 0;
  const total = Math.max(0, base + tax - discount);

  /* keep traveller rows in sync with party size (adults first) */
  useEffect(() => {
    setTravellers((prev) => {
      const next: Traveller[] = [];
      for (let i = 0; i < totalPax; i++) {
        next.push(
          prev[i] ??
            (i < adults
              ? { name: i === 0 ? userName : "", age: i === 0 ? "28" : "", gender: "" }
              : { name: "", age: "7", gender: "" }),
        );
      }
      return next;
    });
  }, [totalPax, adults, userName]);

  const stepErrors = useMemo(() => {
    if (step === 0) {
      const errs: string[] = [];
      if (!selected) errs.push("Choose a departure date.");
      if (totalPax < pkg.minTravellers)
        errs.push(`This trip needs at least ${pkg.minTravellers} traveller(s).`);
      if (pkg.maxTravellers && totalPax > pkg.maxTravellers)
        errs.push(`This trip allows at most ${pkg.maxTravellers} travellers.`);
      if (selected && totalPax > selected.seatsLeft)
        errs.push(`Only ${selected.seatsLeft} seats left on that date.`);
      return errs;
    }
    if (step === 1) {
      const errs: string[] = [];
      travellers.forEach((t, i) => {
        if (!t.name.trim() || t.name.trim().length < 2)
          errs.push(`Traveller ${i + 1}: please enter a full name.`);
        const age = Number(t.age);
        if (!Number.isFinite(age) || age < 1 || age > 120)
          errs.push(`Traveller ${i + 1}: enter a valid age.`);
      });
      return errs;
    }
    return [];
  }, [step, selected, totalPax, pkg, travellers]);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    setCouponError(null);
    try {
      const res = await api.post<{
        code: string;
        discount: number;
        description: string;
      }>("/api/coupons/validate", { code: couponInput.trim(), amount: base + tax });
      setCoupon(res);
      toast.success("Coupon applied", `${res.code} saves you ${formatINR(res.discount)}`);
    } catch (e) {
      setCoupon(null);
      setCouponError(errorMessage(e));
    } finally {
      setCouponBusy(false);
    }
  };

  const confirmAndPay = async () => {
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await api.post<{ booking: { reference: string } }>("/api/bookings", {
        packageSlug: pkg.slug,
        travelDateId: dateId,
        adults,
        children,
        travellers: travellers.map((t, i) => ({
          type: i < adults ? ("ADULT" as const) : ("CHILD" as const),
          name: t.name.trim(),
          age: Number(t.age),
          gender: t.gender || undefined,
          email: i === 0 ? userEmail : undefined,
          phone: i === 0 ? userPhone || undefined : undefined,
        })),
        specialRequests: special || undefined,
        couponCode: coupon?.code || undefined,
      });
      router.push(`/checkout/${res.booking.reference}`);
    } catch (e) {
      const msg = errorMessage(e);
      setFormError(msg);
      if (msg.toLowerCase().includes("sign in")) {
        router.push(`/login?next=${encodeURIComponent(`/booking/${pkg.slug}`)}`);
      } else {
        toast.error("Couldn't create booking", msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const setCount = (kind: "adults" | "children", delta: number) => {
    if (kind === "adults") {
      const min = Math.max(1, pkg.minTravellers - children);
      const max = Math.min(
        20,
        selected ? Math.max(min, selected.seatsLeft - children) : 20,
        pkg.maxTravellers ?? 20,
      );
      setAdults((v) => Math.min(max, Math.max(min, v + delta)));
    } else {
      const max = Math.min(
        10,
        selected ? Math.max(0, selected.seatsLeft - adults) : 10,
        pkg.maxTravellers ?? 10,
      );
      setChildren((v) => Math.min(max, Math.max(0, v + delta)));
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
      {/* --------------------------- main panel --------------------------- */}
      <div className="rounded-3xl border border-line/8 bg-surface p-6 shadow-card md:p-8">
        {/* stepper */}
        <ol className="mb-8 flex items-center gap-2" aria-label="Booking progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex flex-1 items-center gap-2">
              <motion.span
                animate={{
                  backgroundColor: i <= step ? "#C9A45C" : "#ECE3D5",
                  color: i <= step ? "#060911" : "#8F97B3",
                }}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold"
              >
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </motion.span>
              <span
                className={cn(
                  "hidden text-xs font-bold tracking-wide uppercase sm:block",
                  i <= step ? "text-paper" : "text-muted",
                )}
              >
                {label}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className={cn(
                    "h-px flex-1 transition-colors",
                    i < step ? "bg-coral" : "bg-surface/12",
                  )}
                />
              )}
            </li>
          ))}
        </ol>

        <AnimatePresence mode="wait">
          {/* ------------------------------ step 0 ------------------------- */}
          {step === 0 && (
            <motion.div
              key="s0"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35 }}
            >
              <h2 className="display text-2xl font-semibold text-paper">
                Choose your dates & party
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Live seat counts — what you see is what&apos;s actually available.
              </p>

              <div className="mt-6 space-y-2">
                {pkg.dates.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDateId(d.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition",
                      d.id === dateId
                        ? "border-coral bg-coral/10 shadow-coral/40"
                        : "border-line/12 hover:border-coral/50",
                      d.seatsLeft === 0 && "pointer-events-none opacity-45",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <CalendarDays
                        className={cn("h-5 w-5", d.id === dateId ? "text-coral-dark" : "text-muted")}
                      />
                      <span>
                        <span className="block text-sm font-bold text-paper">
                          {formatDate(d.date)}
                        </span>
                        <span className="text-xs text-muted">
                          {d.priceOverride
                            ? `Special price ${formatINR(d.priceOverride)}`
                            : "Standard price"}
                        </span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-[0.65rem] font-bold uppercase",
                        d.seatsLeft <= 5
                          ? "bg-clay/15 text-clay"
                          : "bg-success/12 text-success",
                      )}
                    >
                      {d.seatsLeft} seats
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <CounterRow
                  label="Adults"
                  hint="12+ years"
                  value={adults}
                  onMinus={() => setCount("adults", -1)}
                  onPlus={() => setCount("adults", 1)}
                />
                <CounterRow
                  label="Children"
                  hint="2–11 years"
                  value={children}
                  onMinus={() => setCount("children", -1)}
                  onPlus={() => setCount("children", 1)}
                />
              </div>

              {stepErrors.length > 0 && (
                <ul className="mt-4 space-y-1 rounded-xl bg-danger/8 px-4 py-3 text-xs text-danger">
                  {stepErrors.map((e) => (
                    <li key={e}>• {e}</li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}

          {/* ------------------------------ step 1 ------------------------- */}
          {step === 1 && (
            <motion.div
              key="s1"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35 }}
            >
              <h2 className="display text-2xl font-semibold text-paper">
                Who&apos;s travelling?
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                IDs are checked against these names on departure day.
              </p>

              <div className="mt-6 space-y-5">
                {travellers.map((t, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-line/10 bg-night-2/60 p-4"
                  >
                    <p className="mb-3 flex items-center gap-2 text-[0.68rem] font-bold tracking-widest text-muted uppercase">
                      <UserRound className="h-3.5 w-3.5 text-coral-dark" />
                      {i < adults ? `Adult ${i + 1}` : `Child ${i - adults + 1}`}
                      {i === 0 && <span className="text-teal">· lead traveller</span>}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        label="Full name"
                        required
                        value={t.name}
                        onChange={(e) =>
                          setTravellers((prev) =>
                            prev.map((p, j) => (j === i ? { ...p, name: e.target.value } : p)),
                          )
                        }
                        placeholder="As on ID"
                        className="sm:col-span-1"
                      />
                      <Input
                        label="Age"
                        required
                        type="number"
                        min={1}
                        max={120}
                        value={t.age}
                        onChange={(e) =>
                          setTravellers((prev) =>
                            prev.map((p, j) => (j === i ? { ...p, age: e.target.value } : p)),
                          )
                        }
                      />
                      <Select
                        label="Gender"
                        value={t.gender}
                        onChange={(e) =>
                          setTravellers((prev) =>
                            prev.map((p, j) => (j === i ? { ...p, gender: e.target.value } : p)),
                          )
                        }
                        options={[
                          { value: "", label: "Prefer not to say" },
                          { value: "Female", label: "Female" },
                          { value: "Male", label: "Male" },
                          { value: "Other", label: "Other" },
                        ]}
                      />
                    </div>
                  </div>
                ))}

                <div>
                  <label
                    htmlFor="special"
                    className="mb-1.5 block text-[0.78rem] font-semibold tracking-wide text-paper-2 uppercase"
                  >
                    Special requests (optional)
                  </label>
                  <textarea
                    id="special"
                    value={special}
                    onChange={(e) => setSpecial(e.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder="Vegetarian meals, wheelchair access, celebration cake…"
                    className="w-full rounded-xl border border-line/12 bg-surface px-4 py-3 text-sm outline-none transition focus:border-coral focus:ring-4 focus:ring-coral/15"
                  />
                  <p className="mt-1 text-right text-xs text-muted">{special.length}/500</p>
                </div>
              </div>

              {stepErrors.length > 0 && (
                <ul className="mt-4 space-y-1 rounded-xl bg-danger/8 px-4 py-3 text-xs text-danger">
                  {stepErrors.map((e) => (
                    <li key={e}>• {e}</li>
                  ))}
                </ul>
              )}
            </motion.div>
          )}

          {/* ------------------------------ step 2 ------------------------- */}
          {step === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35 }}
            >
              <h2 className="display text-2xl font-semibold text-paper">
                Review & confirm
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Prices below are computed on our servers from live inventory.
              </p>

              {/* summary card */}
              <div className="mt-6 rounded-2xl border border-line/10 bg-night-2/70 p-5">
                <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
                  <Field label="Package" value={pkg.name} />
                  <Field label="Destination" value={pkg.destinationName} />
                  <Field label="Departure" value={selected ? formatDate(selected.date) : "—"} />
                  <Field
                    label="Party"
                    value={`${adults} adult${adults > 1 ? "s" : ""}${children ? `, ${children} child${children > 1 ? "ren" : ""}` : ""}`}
                  />
                </div>
                <div className="mt-4 border-t border-line/10 pt-4">
                  <p className="mb-2 text-[0.65rem] font-bold tracking-widest text-muted uppercase">
                    Travellers
                  </p>
                  <ul className="space-y-1 text-sm text-paper-2">
                    {travellers.map((t, i) => (
                      <li key={i} className="flex justify-between gap-4">
                        <span>
                          {i + 1}. {t.name || "—"}
                          <span className="text-muted"> · {t.age} yrs</span>
                        </span>
                        <span className="text-xs font-semibold text-muted">
                          {i < adults ? "Adult" : "Child"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* coupon */}
              <div className="mt-5">
                <p className="mb-2 text-[0.68rem] font-bold tracking-widest text-muted uppercase">
                  Coupon code
                </p>
                {coupon ? (
                  <div className="flex items-center justify-between rounded-xl border border-success/40 bg-success/8 px-4 py-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-success">
                      <Tag className="h-4 w-4" /> {coupon.code} — {formatINR(coupon.discount)} off
                      <span className="font-normal text-muted">({coupon.description})</span>
                    </span>
                    <button
                      onClick={() => {
                        setCoupon(null);
                        setCouponInput("");
                      }}
                      aria-label="Remove coupon"
                      className="text-muted hover:text-danger"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="WELCOME10"
                      aria-label="Coupon code"
                      error={couponError ?? undefined}
                      className="h-11"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={applyCoupon}
                      loading={couponBusy}
                      className="h-11 shrink-0"
                    >
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              {formError && (
                <div className="mt-5 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                  {formError}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* nav */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line/8 pt-6">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || submitting}
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>

          {step < 2 ? (
            <Button
              type="button"
              onClick={() => {
                if (stepErrors.length === 0) setStep((s) => s + 1);
              }}
              disabled={stepErrors.length > 0}
            >
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={confirmAndPay}
              loading={submitting}
              size="lg"
            >
              {submitting ? "Reserving seats…" : "Confirm & continue to payment"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </div>

      {/* ---------------------------- price rail --------------------------- */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-3xl border border-line/10 bg-surface text-paper shadow-luxe">
          <div className="border-b border-white/10 px-6 py-5">
            <p className="eyebrow text-coral">Price breakdown</p>
            <p className="display mt-1 text-xl font-semibold">{pkg.name}</p>
          </div>
          <div className="space-y-3 px-6 py-5 text-sm">
            <Line
              label={`${adults} × adult${adults > 1 ? "s" : ""}`}
              value={formatINR(adults * pkg.pricePerPerson)}
            />
            {children > 0 && (
              <Line
                label={`${children} × child`}
                value={formatINR(children * perChild)}
              />
            )}
            <Line label="Taxes & fees (12%)" value={formatINR(tax)} />
            {discount > 0 && (
              <Line
                label={`Coupon ${coupon?.code}`}
                value={`− ${formatINR(discount)}`}
                accent
              />
            )}
            <div className="flex items-center justify-between border-t border-white/12 pt-3.5">
              <span className="text-sm font-bold">Total payable</span>
              <motion.span
                key={total}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="display text-2xl font-semibold text-coral-light"
              >
                {formatINR(total)}
              </motion.span>
            </div>
          </div>
          <div className="bg-surface/5 px-6 py-4 text-[0.7rem] leading-relaxed text-muted">
            <Ticket className="mb-1 h-4 w-4 text-coral" />
            Seats are reserved the moment you confirm. Payment that follows is
            a complete simulation — no card, UPI or bank details are ever
            collected.
          </div>
        </div>
      </aside>
    </div>
  );
}

function Line({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted">{label}</span>
      <span className={cn("font-semibold", accent ? "text-success" : "text-paper")}>
        {value}
      </span>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[0.62rem] font-bold tracking-widest text-muted uppercase">
        {label}
      </p>
      <p className="mt-0.5 font-semibold text-paper">{value}</p>
    </div>
  );
}

function CounterRow({
  label,
  hint,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  hint: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-line/12 bg-night-2/70 px-5 py-4">
      <span className="flex items-center gap-2.5">
        <Users className="h-4.5 w-4.5 text-coral-dark" />
        <span>
          <span className="block text-sm font-bold text-paper">{label}</span>
          <span className="text-xs text-muted">{hint}</span>
        </span>
      </span>
      <span className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Fewer ${label}`}
          onClick={onMinus}
          className="grid h-9 w-9 place-items-center rounded-full border border-line/15 transition hover:border-coral hover:text-coral-dark"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-5 text-center font-bold text-paper">{value}</span>
        <button
          type="button"
          aria-label={`More ${label}`}
          onClick={onPlus}
          className="grid h-9 w-9 place-items-center rounded-full border border-line/15 transition hover:border-coral hover:text-coral-dark"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </span>
    </div>
  );
}
