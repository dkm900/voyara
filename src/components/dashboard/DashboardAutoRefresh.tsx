"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * Re-renders dashboard server components (counts, latest booking, profile)
 * when the tab is revisited or the page is restored from the bfcache, so
 * the overview never shows stale numbers after booking elsewhere.
 */
export function DashboardAutoRefresh() {
  const router = useRouter();
  const last = useRef(0);

  useEffect(() => {
    const run = (force = false) => {
      const now = Date.now();
      if (!force && now - last.current < 4000) return;
      last.current = now;
      router.refresh();
    };
    const onVis = () => {
      if (!document.hidden) run();
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) run(true);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [router]);

  return null;
}
