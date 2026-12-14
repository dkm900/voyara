import { handleApi, ok, fail } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/auth/me — current session user (or 401). */
export const GET = handleApi(async () => {
  const user = await getSessionUser();
  if (!user) return fail("Not signed in.", 401);
  return ok({ user });
});
