import { useEffect, useRef } from "react";

/**
 * Re-runs `cb` whenever the tab becomes visible again or the page is
 * restored from the back/forward cache — so dashboard lists never show
 * stale data after booking in another tab or navigating back.
 */
export function useRefreshOnVisible(cb: () => void, throttleMs = 4000) {
  const last = useRef(0);
  const fn = useRef(cb);

  useEffect(() => {
    fn.current = cb;
  }, [cb]);

  useEffect(() => {
    const run = (force = false) => {
      const now = Date.now();
      if (!force && now - last.current < throttleMs) return;
      last.current = now;
      fn.current();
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
  }, [throttleMs]);
}
