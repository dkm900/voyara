/**
 * Centralised, validated environment access.
 *
 * Every value is read lazily through getters, so importing this module is
 * always safe — including during `next build`. Missing variables only throw
 * when they are actually used at runtime, with a message that names the
 * variable and where to set it.
 */

function require(name: string, hint: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. ${hint} ` +
        `Set it in Vercel → Project Settings → Environment Variables ` +
        `(or in .env for local development — see .env.example).`,
    );
  }
  return value;
}

export const env = {
  get databaseUrl() {
    // Runtime pool (Supavisor transaction pooler, port 6543).
    return require(
      "DATABASE_URL",
      "Use the pooled connection string from Supabase → Project Settings → Database.",
    );
  },
  get directUrl() {
    // Migrations only (session mode, port 5432); falls back to DATABASE_URL.
    return process.env.DIRECT_URL || this.databaseUrl;
  },
  get authSecret() {
    const secret = process.env.AUTH_SECRET;
    if (!secret || secret.length < 16) {
      throw new Error(
        "AUTH_SECRET is missing or shorter than 16 characters. " +
          "Generate one with: openssl rand -base64 48",
      );
    }
    return secret;
  },
  get appUrl() {
    const url = process.env.NEXT_PUBLIC_APP_URL;
    if (url) return url;
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "NEXT_PUBLIC_APP_URL must be set in production (e.g. https://your-app.vercel.app).",
      );
    }
    return "http://localhost:3000"; // development fallback only
  },
  get cloudinaryCloudName() {
    return process.env.CLOUDINARY_CLOUD_NAME || "";
  },
  get cloudinaryUploadPreset() {
    return process.env.CLOUDINARY_UPLOAD_PRESET || "";
  },
  get supabaseUrl() {
    return process.env.SUPABASE_URL || "";
  },
  get supabaseServiceRoleKey() {
    return process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  },
  get storageBucket() {
    return process.env.SUPABASE_STORAGE_BUCKET || "voyara-uploads";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
};
