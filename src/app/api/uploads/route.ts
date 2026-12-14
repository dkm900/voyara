import { handleApi, ok, fail } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/uploads — admin image upload.
 *  • If Cloudinary is configured (CLOUDINARY_CLOUD_NAME + preset) the file is
 *    pushed there.
 *  • Otherwise the file is stored locally under /public/uploads so the demo
 *    works with zero external accounts.
 * Accepts multipart/form-data with a single `file` field (jpg/png/webp ≤ 5 MB).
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
      console.warn("[uploads] cloudinary rejected, falling back to local:", res.status);
    } catch (e) {
      console.warn("[uploads] cloudinary unreachable, falling back to local:", e);
    }
  }

  // --- local fallback -------------------------------------------------
  const name = `${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

  return ok({ url: `/uploads/${name}`, provider: "local" }, { status: 201 });
});
