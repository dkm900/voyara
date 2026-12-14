"use client";

import { useEffect } from "react";
import { TOKEN_KEY } from "./TokenRestore";

/**
 * Keeps the `?t=` session token alive across in-app navigation when cookies
 * are unavailable (cross-site iframe previews, Set-Cookie-stripping proxies).
 *
 * - Seeds localStorage from the URL token on every authed page load.
 * - Capture-phase click handler rewrites same-origin in-app links to carry
 *   `t` BEFORE Next.js/React handle the click, so both client-side and
 *   full-page navigations stay authenticated. Modifier-clicks, external
 *   links and links that already carry `t` are left alone.
 */
export function TokenNavGuard() {
  useEffect(() => {
    const seed = new URLSearchParams(window.location.search).get("t");
    if (seed) {
      try {
        window.localStorage.setItem(TOKEN_KEY, seed);
      } catch {
        /* ignore */
      }
    }

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const a = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      // same-origin in-app links only (incl. /api/... pdf downloads)
      if (!href.startsWith("/") || href.startsWith("//")) return;
      let token: string | null = null;
      try {
        token = window.localStorage.getItem(TOKEN_KEY);
      } catch {
        /* ignore */
      }
      if (!token) return;
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin) return;
      if (url.searchParams.has("t")) return;
      url.searchParams.set("t", token);
      a.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
