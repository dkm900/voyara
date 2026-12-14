"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Tag, Trash2, X } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Badge, EmptyState, Skeleton } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";

type CouponRow = {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FLAT";
  value: number;
  minAmount: number | null;
  maxDiscount: number | null;
  validFrom: string;
  validUntil: string;
  usageCount: number;
  usageLimit: number | null;
  active: boolean;
  isSample: boolean;
};

type Form = Omit<CouponRow, "id" | "usageCount" | "isSample">;

const blank = (): Form => ({
  code: "",
  type: "PERCENTAGE",
  value: 10,
  minAmount: 5000,
  maxDiscount: 3000,
  validFrom: new Date().toISOString().slice(0, 10),
  validUntil: new Date(Date.now() + 90 * 86400_000).toISOString().slice(0, 10),
  usageLimit: 100,
  active: true,
});

export function AdminCouponsClient() {
  const toast = useToast();
  const [items, setItems] = useState<CouponRow[] | null>(null);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<(Form & { id?: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ items: CouponRow[] }>("/api/admin/coupons");
      setItems(res.items);
    } catch (e) {
      toast.error("Couldn't load coupons", errorMessage(e));
      setItems([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!form) return;
    setBusy(true);
    setError(null);
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        validFrom: new Date(form.validFrom).toISOString(),
        validUntil: new Date(form.validUntil).toISOString(),
      };
      if (form.id) {
        await api.patch(`/api/admin/coupons/${form.id}`, payload);
        toast.success("Coupon updated");
      } else {
        await api.post("/api/admin/coupons", payload);
        toast.success("Coupon created");
      }
      setForm(null);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (c: CouponRow) => {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    try {
      await api.del(`/api/admin/coupons/${c.id}`);
      toast.success("Coupon deleted");
      await load();
    } catch (e) {
      toast.error("Couldn't delete", errorMessage(e));
    }
  };

  const now = Date.now();
  const filtered = (items ?? []).filter((c) =>
    q ? c.code.includes(q.toUpperCase()) : true,
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-ink-300" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by code…"
            className="h-11 w-full rounded-full border border-ink-900/12 bg-white pl-11 pr-4 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
            aria-label="Search coupons"
          />
        </div>
        <Button onClick={() => { setForm(blank()); setError(null); }}>
          <Plus className="h-4 w-4" /> New coupon
        </Button>
      </div>

      {items === null ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 rounded-3xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-8 w-8" />}
          title="No coupons found"
          description="Create a code to offer discounts at checkout."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => {
            const expired = new Date(c.validUntil).getTime() < now;
            const state = !c.active ? "Inactive" : expired ? "Expired" : "Live";
            return (
              <article
                key={c.id}
                className="relative overflow-hidden rounded-3xl border border-ink-900/8 bg-white p-5 shadow-card"
              >
                <div className="absolute -top-8 -right-8 h-24 w-24 rounded-full bg-gold/12" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="display text-lg font-bold tracking-wider text-ink-900">
                      {c.code}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-500">
                      {c.type === "PERCENTAGE"
                        ? `${c.value}% off up to ${c.maxDiscount ? formatINR(c.maxDiscount) : "no cap"}`
                        : `${formatINR(c.value)} off`}
                    </p>
                  </div>
                  <Badge tone={state === "Live" ? "success" : state === "Expired" ? "danger" : "muted"}>
                    {state}
                  </Badge>
                </div>
                <dl className="relative mt-4 space-y-1.5 text-xs text-ink-400">
                  <div className="flex justify-between">
                    <dt>Min. order</dt>
                    <dd className="font-medium text-ink-800">
                      {c.minAmount ? formatINR(c.minAmount) : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Valid</dt>
                    <dd className="font-medium text-ink-800">
                      {new Date(c.validFrom).toLocaleDateString("en-IN")} →{" "}
                      {new Date(c.validUntil).toLocaleDateString("en-IN")}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Usage</dt>
                    <dd className="font-medium text-ink-800">
                      {c.usageCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                    </dd>
                  </div>
                  {c.isSample && (
                    <div className="flex justify-between">
                      <dt>Origin</dt>
                      <dd className="font-medium text-gold-dark">Seeded sample</dd>
                    </div>
                  )}
                </dl>
                <div className="relative mt-4 flex gap-2 border-t border-ink-900/6 pt-3.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setForm({
                        id: c.id,
                        code: c.code,
                        type: c.type,
                        value: c.value,
                        minAmount: c.minAmount,
                        maxDiscount: c.maxDiscount,
                        validFrom: new Date(c.validFrom).toISOString().slice(0, 10),
                        validUntil: new Date(c.validUntil).toISOString().slice(0, 10),
                        usageLimit: c.usageLimit,
                        active: c.active,
                      });
                      setError(null);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => remove(c)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-80 grid place-items-center p-4">
          <div className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm" onClick={() => setForm(null)} />
          <div className="relative w-full max-w-lg rounded-3xl bg-cream p-6 shadow-luxe">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="display text-xl font-semibold text-ink-900">
                {form.id ? "Edit coupon" : "New coupon"}
              </h2>
              <button onClick={() => setForm(null)} aria-label="Close" className="rounded-full p-2 text-ink-400 hover:bg-ink-900/8">
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <Input
                label="Code"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                hint="Shown to customers at checkout"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as Form["type"] })}
                  options={[
                    { value: "PERCENTAGE", label: "Percentage (%)" },
                    { value: "FLAT", label: "Flat (₹)" },
                  ]}
                />
                <Input
                  label={form.type === "PERCENTAGE" ? "Percent off" : "Amount off (₹)"}
                  type="number"
                  required
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                />
                <Input
                  label="Min. order (₹)"
                  type="number"
                  value={form.minAmount ?? ""}
                  onChange={(e) => setForm({ ...form, minAmount: e.target.value ? Number(e.target.value) : null })}
                />
                <Input
                  label="Max discount (₹)"
                  type="number"
                  value={form.maxDiscount ?? ""}
                  onChange={(e) => setForm({ ...form, maxDiscount: e.target.value ? Number(e.target.value) : null })}
                />
                <Input
                  label="Valid from"
                  type="date"
                  value={form.validFrom}
                  onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                />
                <Input
                  label="Valid until"
                  type="date"
                  value={form.validUntil}
                  onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                />
                <Input
                  label="Usage limit"
                  type="number"
                  value={form.usageLimit ?? ""}
                  onChange={(e) => setForm({ ...form, usageLimit: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm font-semibold text-ink-800">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="h-4.5 w-4.5 accent-[#C9A45C]"
                />
                Active
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button onClick={save} loading={busy}>
                {form.id ? "Save changes" : "Create coupon"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
