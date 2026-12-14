import { handleApi, ok } from "@/lib/api";
import { destroySession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/auth/logout — clear the session cookie. */
export const POST = handleApi(async () => {
  await destroySession();
  return ok({ loggedOut: true });
});
