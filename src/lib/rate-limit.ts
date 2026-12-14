/**
 * Lightweight in-memory sliding-window rate limiter.
 * Suitable for a single-instance demo deployment; swap for Redis in scale-out.
 */

type Bucket = number[];

const store = new Map<string, Bucket>();

const WINDOW_MS = 60_000;

export function rateLimit(key: string, limit = 30, windowMs = WINDOW_MS): boolean {
  const now = Date.now();
  const bucket = store.get(key) ?? [];
  const recent = bucket.filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    store.set(key, recent);
    return false;
  }
  recent.push(now);
  store.set(key, recent);
  return true;
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

/** Periodic cleanup so the map does not grow unbounded. */
if (typeof setInterval === "function") {
  setInterval(
    () => {
      const now = Date.now();
      for (const [key, bucket] of store) {
        const recent = bucket.filter((t) => now - t < WINDOW_MS);
        if (recent.length === 0) store.delete(key);
        else store.set(key, recent);
      }
    },
    5 * 60_000,
  ).unref?.();
}
