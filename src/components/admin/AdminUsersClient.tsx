"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Search, ShieldCheck, Trash2, Users, UserRound } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/Card";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
  emailVerified: boolean;
  createdAt: string;
  totalBookings: number;
  lifetimeValue: number;
  lastStatus: string | null;
};

export function AdminUsersClient() {
  const toast = useToast();
  const [items, setItems] = useState<UserRow[] | null>(null);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ items: UserRow[] }>("/api/admin/users");
      setItems(res.items);
    } catch (e) {
      toast.error("Couldn't load users", errorMessage(e));
      setItems([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleRole = async (u: UserRow) => {
    const next = u.role === "ADMIN" ? "CUSTOMER" : "ADMIN";
    const warn =
      next === "CUSTOMER" && u.role === "ADMIN"
        ? "Demote this admin to customer?"
        : `Promote ${u.name} to admin? They will get full access to the admin panel.`;
    if (!confirm(warn)) return;
    setBusyId(u.id);
    try {
      await api.patch(`/api/admin/users/${u.id}`, { role: next });
      toast.success(`Role updated — now ${next.toLowerCase()}`);
      await load();
    } catch (e) {
      toast.error("Couldn't update role", errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (u: UserRow) => {
    if (!confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    setBusyId(u.id);
    try {
      await api.del(`/api/admin/users/${u.id}`);
      toast.success("User deleted");
      await load();
    } catch (e) {
      toast.error("Couldn't delete", errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const filtered = (items ?? []).filter((u) =>
    q ? [u.name, u.email, u.role].some((v) => v.toLowerCase().includes(q.toLowerCase())) : true,
  );

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute inset-y-0 left-4 my-auto h-4 w-4 text-ink-300" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email or role…"
            className="h-11 w-full rounded-full border border-ink-900/12 bg-white pl-11 pr-4 text-sm outline-none focus:border-gold focus:ring-4 focus:ring-gold/15"
            aria-label="Search users"
          />
        </div>
        <span className="text-sm text-ink-400">
          <b className="text-ink-900">{items?.length ?? 0}</b> users
        </span>
      </div>

      {items === null ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8" />}
          title="No users found"
          description="Try a different search."
        />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-ink-900/8 bg-white shadow-card">
          <table className="w-full min-w-2xl text-left text-sm">
            <thead>
              <tr className="border-b border-ink-900/8 text-[0.68rem] font-bold tracking-wider text-ink-400 uppercase">
                <th className="px-5 py-3.5">User</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Bookings</th>
                <th className="px-4 py-3.5">Lifetime value</th>
                <th className="px-4 py-3.5">Last booking</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-900/6">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-cream-100/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-900 text-xs font-bold text-gold">
                        {u.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="flex items-center gap-1.5 font-semibold text-ink-900">
                          {u.name}
                          {u.emailVerified && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-success" aria-label="Verified" />
                          )}
                        </p>
                        <p className="text-xs text-ink-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={u.role === "ADMIN" ? "gold" : "muted"}>
                      {u.role === "ADMIN" ? (
                        <ShieldCheck className="h-2.5 w-2.5" />
                      ) : null}
                      {u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-ink-800">{u.totalBookings}</td>
                  <td className="px-4 py-3.5 font-semibold text-ink-900">
                    {u.lifetimeValue ? `₹${u.lifetimeValue.toLocaleString("en-IN")}` : "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    {u.lastStatus ? (
                      <Badge tone={u.lastStatus === "CONFIRMED" ? "success" : "muted"}>
                        {u.lastStatus}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-400">
                    {new Date(u.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleRole(u)}
                        loading={busyId === u.id}
                      >
                        {u.role === "ADMIN" ? "Demote" : "Make admin"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger"
                        onClick={() => remove(u)}
                        loading={busyId === u.id}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 flex items-center gap-2 text-xs text-ink-400">
        <UserRound className="h-3.5 w-3.5" /> Seeded demo accounts are marked as sample users in the
        README. Deleting a user is permanent.
      </p>
    </div>
  );
}
