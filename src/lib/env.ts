/**
 * Centralised, validated environment access.
 * Server-only values are read lazily so the module can be imported safely.
 */

export const env = {
  get databaseUrl() {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    return url;
  },
  get authSecret() {
    const secret = process.env.AUTH_SECRET;
    if (!secret || secret.length < 16) {
      throw new Error("AUTH_SECRET is missing or too short (min 16 chars)");
    }
    return secret;
  },
  get appUrl() {
    return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  },
  get cloudinaryCloudName() {
    return process.env.CLOUDINARY_CLOUD_NAME || "";
  },
  get cloudinaryUploadPreset() {
    return process.env.CLOUDINARY_UPLOAD_PRESET || "";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
};
