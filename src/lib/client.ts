/** Small browser-side fetch helpers for the JSON API envelope. */

export class ApiClientError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  // Carry the session token when the browser cookie is unavailable (e.g.
  // preview embedded in a cross-site iframe). Same JWT the cookie holds.
  if (typeof window !== "undefined") {
    try {
      const t = window.localStorage.getItem("voyara_token");
      if (t && !headers["Authorization"]) headers["Authorization"] = `Bearer ${t}`;
    } catch {
      /* storage may be unavailable — cookie path still applies */
    }
  }
  const res = await fetch(url, {
    ...options,
    headers,
    cache: "no-store",
  });

  let body: { ok?: boolean; data?: T; error?: string; details?: unknown };
  try {
    body = await res.json();
  } catch {
    throw new ApiClientError("Unexpected server response.", res.status);
  }

  if (!res.ok || body.ok === false) {
    throw new ApiClientError(
      body.error ?? "Something went wrong.",
      res.status,
      body.details,
    );
  }
  return body.data as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, data?: unknown) =>
    request<T>(url, { method: "POST", body: JSON.stringify(data ?? {}) }),
  patch: <T>(url: string, data?: unknown) =>
    request<T>(url, { method: "PATCH", body: JSON.stringify(data ?? {}) }),
  del: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};

/** Extract a friendly message from an ApiClientError (incl. field details). */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiClientError) {
    if (Array.isArray(e.details) && e.details.length > 0) {
      const first = e.details[0] as { message?: string };
      if (first?.message) return first.message;
    }
    return e.message;
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}
