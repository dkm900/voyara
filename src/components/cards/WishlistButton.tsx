"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api, errorMessage } from "@/lib/client";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";

/**
 * Heart toggle — persists to the DB wishlist (requires sign-in).
 * Initial state is fetched lazily on mount.
 */
export function WishlistButton({
  packageSlug,
  destinationSlug,
  dark = true,
  className,
}: {
  packageSlug?: string;
  destinationSlug?: string;
  dark?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // No stored session token → almost certainly signed out; skip the
        // guaranteed-401 probe (keeps the console clean for anonymous
        // visitors). Clicking still works via the cookie session.
        if (
          typeof window !== "undefined" &&
          !window.localStorage.getItem("voyara_token")
        ) {
          if (alive) setChecked(true);
          return;
        }
        const data = await api.get<{
          destinations: Array<{ slug: string }>;
          packages: Array<{ slug: string }>;
        }>("/api/wishlist");
        if (!alive) return;
        const hit =
          (destinationSlug && data.destinations.some((d) => d.slug === destinationSlug)) ||
          (packageSlug && data.packages.some((p) => p.slug === packageSlug));
        setSaved(!!hit);
      } catch {
        /* not signed in — stay unhearted */
      } finally {
        if (alive) setChecked(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [packageSlug, destinationSlug]);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    setBusy(true);
    try {
      const res = await api.post<{ saved: boolean }>("/api/wishlist", {
        packageSlug,
        destinationSlug,
      });
      setSaved(res.saved);
      toast.success(res.saved ? "Saved to wishlist" : "Removed from wishlist");
      router.refresh();
    } catch (err) {
      const msg = errorMessage(err);
      if (msg.toLowerCase().includes("sign in")) {
        toast.info("Sign in first", "Save trips to your wishlist after logging in.");
        router.push("/login");
      } else {
        toast.error("Couldn't update wishlist", msg);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!checked) return <span className="h-8 w-8" aria-hidden />;

  return (
    <button
      onClick={toggle}
      aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={saved}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-full backdrop-blur transition-colors",
        dark
          ? "bg-deep/45 text-paper hover:bg-deep/70"
          : "bg-surface/80 text-paper hover:bg-surface",
        saved && "text-rose",
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={saved ? "on" : "off"}
          initial={{ scale: 0.5 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.5 }}
          transition={{ type: "spring", stiffness: 500, damping: 24 }}
        >
          <Heart
            className={cn("h-4 w-4 transition", saved && "text-rose")}
            fill={saved ? "currentColor" : "none"}
          />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
