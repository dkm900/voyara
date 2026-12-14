"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save, ShieldCheck, User } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { timeAgo } from "@/lib/utils";

export function SettingsClient({
  profile,
}: {
  profile: {
    name: string;
    email: string;
    phone: string;
    role: string;
    createdAt: string;
  };
}) {
  const router = useRouter();
  const toast = useToast();

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.patch("/api/profile", { kind: "profile", data: { name, phone } });
      toast.success("Profile updated");
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err);
      toast.error("Couldn't save", msg);
      if (err && typeof err === "object" && Array.isArray((err as { details?: unknown }).details)) {
        const map: Record<string, string> = {};
        for (const d of (err as { details: Array<{ field?: string; message: string }> }).details) {
          if (d.field) map[d.field] = d.message;
        }
        setErrors(map);
      }
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwErrors({});
    try {
      await api.patch("/api/profile", {
        kind: "password",
        data: { currentPassword, newPassword },
      });
      toast.success("Password changed");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      const msg = errorMessage(err);
      toast.error("Couldn't change password", msg);
      if (err && typeof err === "object" && Array.isArray((err as { details?: unknown }).details)) {
        const map: Record<string, string> = {};
        for (const d of (err as { details: Array<{ field?: string; message: string }> }).details) {
          if (d.field) map[d.field] = d.message;
        }
        setPwErrors(map);
      }
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={saveProfile}
        className="rounded-3xl border border-line/8 bg-surface p-6"
      >
        <p className="eyebrow mb-5 flex items-center gap-2 text-coral-dark">
          <User className="h-4 w-4" /> Personal details
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            error={errors.name}
          />
          <Input
            label="Email"
            value={profile.email}
            disabled
            hint="Email changes aren't supported in this demo."
          />
          <Input
            label="Mobile"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="98765 43210"
            inputMode="numeric"
            error={errors.phone}
          />
          <Input label="Role" value={profile.role} disabled />
        </div>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-xs text-muted">
            Member since {timeAgo(profile.createdAt)}
          </span>
          <Button type="submit" loading={saving}>
            <Save className="h-4 w-4" /> Save changes
          </Button>
        </div>
      </form>

      <form
        onChange={(e) => e.preventDefault()}
        onSubmit={changePassword}
        className="rounded-3xl border border-line/8 bg-surface p-6"
      >
        <p className="eyebrow mb-5 flex items-center gap-2 text-coral-dark">
          <KeyRound className="h-4 w-4" /> Change password
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
            error={pwErrors.currentPassword}
          />
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            autoComplete="new-password"
            hint="8+ characters with a letter and a number."
            error={pwErrors.newPassword}
          />
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" variant="dark" loading={pwBusy}>
            Update password
          </Button>
        </div>
      </form>

      <div className="flex items-start gap-3 rounded-3xl border border-teal/25 bg-teal/8 p-5 text-sm leading-relaxed text-paper-2">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal" />
        Passwords are hashed with bcrypt (12 rounds) and sessions are signed
        JWTs in httpOnly cookies. Your private data is only ever served to your
        own session, enforced on the server.
      </div>
    </div>
  );
}
