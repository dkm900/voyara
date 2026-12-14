import { NextResponse } from "next/server";

/** Standard API envelope helpers. */
export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(
  message: string,
  status = 400,
  details?: unknown,
  init?: ResponseInit,
) {
  return NextResponse.json(
    { ok: false, error: message, ...(details !== undefined ? { details } : {}) },
    { status, ...init },
  );
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/**
 * Wraps a route handler with consistent error handling.
 * Zod errors are surfaced as 400 with field details.
 * Extra route-handler arguments (e.g. `{ params }`) are passed through.
 */
export function handleApi<Args extends unknown[]>(
  handler: (req: Request, ...args: Args) => Promise<Response>,
) {
  return async (req: Request, ...args: Args): Promise<Response> => {
    try {
      return await handler(req, ...args);
    } catch (error) {
      if (error instanceof ApiError) {
        return fail(error.message, error.status, error.details);
      }
      if (error && typeof error === "object" && "name" in error && error.name === "ZodError") {
        const zod = error as { issues?: Array<{ path: (string | number)[]; message: string }> };
        return fail(
          "Please check the highlighted fields.",
          400,
          zod.issues?.map((i) => ({ field: i.path.join("."), message: i.message })),
        );
      }
      console.error("[api] unhandled error:", error);
      return fail("Something went wrong. Please try again.", 500);
    }
  };
}

export async function readJson<T = unknown>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ApiError("Invalid JSON body", 400);
  }
}
