import { handleApi, ok, fail } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { randomBytes } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/uploads — admin image upload.
 *  • If Cloudinary is configured (CLOUDINARY_CLOUD_NAME + preset) the file is
 *    pushed there (unchanged behaviour).
 *  • Otherwise the file is pushed to Supabase Storage through the Storage
 *    REST API using the service-role key. Vercel's filesystem is read-only
 *    and non-persistent, so there is NO local-disk fallback any more.
 * Accepts multipart/form-data with a single `file` field (jpg/png/webp/avif ≤ 5 MB).
 */
export const POST = handleApi(async (req) => {
  await requireAdmin();

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("No file received.", 400);
  if (!file.type.startsWith("image/")) return fail("Only images are allowed.", 400);
  if (file.size > 5 * 1024 * 1024) return fail("Image must be ≤ 5 MB.", 400);

  const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
  if (!["jpg", "jpeg", "png", "webp", "avif"].includes(ext)) {
    return fail("Unsupported image format.", 400);
  }

  // --- Cloudinary (optional) -----------------------------------------
  if (env.cloudinaryCloudName && env.cloudinaryUploadPreset) {
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("upload_preset", env.cloudinaryUploadPreset);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
        { method: "POST", body: fd },
      );
      if (res.ok) {
        const data = (await res.json()) as { secure_url: string };
        return ok({ url: data.secure_url, provider: "cloudinary" });
      }
      console.warn("[uploads] cloudinary rejected:", res.status);
    } catch (e) {
      console.warn("[uploads] cloudinary unreachable:", e);
    }
  }

  // --- Supabase Storage (default on Vercel) --------------------------
  const base = env.supabaseUrl.replace(/\/$/, "");
  if (!base || !env.supabaseServiceRoleKey) {
    return fail(
      "No image storage configured. Set CLOUDINARY_* or SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.",
      503,
    );
  }

  const bucket = env.storageBucket;
  const key = `admin/${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  const res = await fetch(`${base}/storage/v1/object/${bucket}/${key}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
      "Content-Type": file.type,
      "x-upsert": "false",
    },
    body: Buffer.from(await file.arrayBuffer()),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[uploads] supabase storage error", res.status, detail.slice(0, 300));
    return fail("Image upload failed — check the Supabase Storage bucket and keys.", 502);
  }

  const url = `${base}/storage/v1/object/public/${bucket}/${key}`;
  return ok({ url, provider: "supabase" }, { status: 201 });
});
