"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Compass, Eye, EyeOff, Lock, Mail, Phone, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
    const params = useSearchParams();
  const toast = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const next = params.get("next") || "/dashboard";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      let token: string | undefined;
      if (mode === "register") {
        const res = await api.post<{ user: { id: string }; token?: string }>(
          "/api/auth/register",
          { name, email, password, phone: phone || undefined },
        );
        token = res.token;
        toast.success("Account created", "Welcome to Voyara.");
      } else {
        const res = await api.post<{ user: { id: string }; token?: string }>(
          "/api/auth/login",
          { email, password },
        );
        token = res.token;
        toast.success("Welcome back", "Signed in successfully.");
      }
      // Full document navigation (not a client-side router push): guarantees
      // the freshly-set session is attached to the first authenticated request
      // and avoids stale client router-cache state after sign-in. The signed
      // token is also passed as ?t= so sign-in survives contexts where the
      // cookie cannot be stored (cross-site iframe previews, proxies that
      // drop Set-Cookie) — middleware turns it back into a session.
      let target = next;
      if (token) {
        try {
          window.localStorage.setItem("voyara_token", token);
        } catch {
          /* storage unavailable — cookie-only flow */
        }
        const url = new URL(target, window.location.origin);
        url.searchParams.set("t", token);
        target = `${url.pathname}${url.search}`;
      }
      // Full document navigation is deliberate after sign-in: the fresh
      // session must be attached by the browser to the first authenticated
      // document request (and ?t= processed by middleware), independent of
      // client router cache state.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(target);
    } catch (err) {
      const msg = errorMessage(err);
      setFormError(msg);
      if (err && typeof err === "object" && "details" in err && Array.isArray((err as { details?: unknown }).details)) {
        const map: Record<string, string> = {};
        for (const d of (err as { details: Array<{ field?: string; message: string }> }).details) {
          if (d.field) map[d.field] = d.message;
        }
        setErrors(map);
      }
    } finally {
      setBusy(false);
    }
  };

  const demoFill = () => {
    setEmail("arjun@example.com");
    setPassword("Travel@123");
  };

  return (
    <div className="w-full max-w-md">
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-line/8 bg-surface p-7 shadow-luxe md:p-9"
      >
        <Link href="/" className="mb-7 inline-flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-surface text-coral">
            <Compass className="h-5 w-5" />
          </span>
          <span className="display text-xl font-semibold text-paper">Voyara</span>
        </Link>

        <h1 className="display text-2xl font-semibold text-paper md:text-3xl">
          {mode === "login" ? "Welcome back." : "Start your story."}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {mode === "login"
            ? "Sign in to manage trips, bookings and saved places."
            : "Create a free account — bookings, wishlist and reviews in one place."}
        </p>

        {formError && (
          <div className="mt-5 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
            {formError}
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && (
            <Input
              label="Full name"
              required
              icon={<User className="h-4 w-4" />}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              error={errors.name}
              autoComplete="name"
            />
          )}
          <Input
            label="Email"
            required
            type="email"
            icon={<Mail className="h-4 w-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            error={errors.email}
            autoComplete="email"
          />
          {mode === "register" && (
            <Input
              label="Mobile (optional)"
              icon={<Phone className="h-4 w-4" />}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              error={errors.phone}
              inputMode="numeric"
            />
          )}
          <Input
            label="Password"
            required
            type={show ? "text" : "password"}
            icon={<Lock className="h-4 w-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "register" ? "Min 8 chars, 1 letter + 1 number" : "••••••••"}
            error={errors.password}
            hint={mode === "register" ? "At least 8 characters with a letter and a number." : undefined}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />

          <div className="relative">
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute -top-7 right-1 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-paper"
            >
              {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {show ? "Hide" : "Show"}
            </button>
          </div>

          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>

        {mode === "login" && (
          <button
            type="button"
            onClick={demoFill}
            className="mt-4 w-full rounded-xl border border-dashed border-coral/60 bg-coral/8 px-4 py-3 text-left text-xs leading-relaxed text-paper-2 transition hover:bg-coral/15"
          >
            <b className="text-coral-dark">Demo customer:</b> arjun@example.com /
            Travel@123 — click to fill.
            <br />
            <b className="text-coral-dark">Admin:</b> admin@voyara.travel / Admin@123
          </button>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          {mode === "login" ? (
            <>
              New to Voyara?{" "}
              <Link href="/register" className="font-semibold text-coral-dark hover:underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-coral-dark hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </motion.div>
    </div>
  );
}
