"use client";

import { useEffect } from "react";

export const TOKEN_KEY = "voyara_token";

/**
 * Restores a stored session token when the visitor lands on /login (or
 * /register) without a working cookie — e.g. after a bounce caused by
 * blocked third-party cookies. One-shot: the key is removed before the
 * redirect so an invalid token can never loop.
 */
export function TokenRestore() {
  useEffect(() => {
    try {
      const t = window.localStorage.getItem(TOKEN_KEY);
      if (!t) return;
      window.localStorage.removeItem(TOKEN_KEY);
      const url = new URL("/dashboard", window.location.origin);
      url.searchParams.set("t", t);
      window.location.replace(url.toString());
    } catch {
      /* storage unavailable — show the login form */
    }
  }, []);
  return null;
}
