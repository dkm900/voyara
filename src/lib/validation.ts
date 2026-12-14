import { z } from "zod";

/** Centralised request validation. Used by API routes and server actions. */

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: passwordSchema,
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: passwordSchema,
});

const travellerSchema = z.object({
  type: z.enum(["ADULT", "CHILD"]),
  name: z.string().trim().min(2, "Traveller name is required").max(80),
  age: z.number().int().min(1, "Age must be at least 1").max(120),
  gender: z.string().trim().max(20).optional(),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
  phone: z.string().trim().optional(),
});

export const bookingCreateSchema = z
  .object({
    packageSlug: z.string().min(1),
    travelDateId: z.string().min(1),
    adults: z.number().int().min(1).max(20),
    children: z.number().int().min(0).max(10),
    travellers: z.array(travellerSchema).min(1),
    specialRequests: z.string().max(500).optional(),
    couponCode: z.string().trim().max(40).optional(),
  })
  .refine((d) => d.travellers.length === d.adults + d.children, {
    message: "Traveller details must match the number of travellers",
    path: ["travellers"],
  });

export const couponValidateSchema = z.object({
  code: z.string().trim().min(3).max(40),
  amount: z.number().int().min(0),
});

export const paymentSchema = z.object({
  bookingReference: z.string().min(4),
  method: z.enum(["UPI", "CARD", "NET_BANKING", "CASH_ON_ARRIVAL"]),
  /** Explicit demo scenario — no real payment data is ever accepted. */
  scenario: z.enum(["SUCCESS", "FAILED", "CANCELLED"]).optional(),
});

export const reviewSchema = z
  .object({
    packageSlug: z.string().optional(),
    destinationSlug: z.string().optional(),
    bookingReference: z.string().optional(),
    rating: z.number().int().min(1, "Pick a rating").max(5),
    title: z.string().trim().max(120).optional(),
    comment: z
      .string()
      .trim()
      .min(10, "Please write at least 10 characters")
      .max(1200),
  })
  .refine((d) => d.packageSlug || d.destinationSlug, {
    message: "A package or destination is required",
  });

export const wishlistSchema = z.object({
  packageSlug: z.string().optional(),
  destinationSlug: z.string().optional(),
}).refine((d) => d.packageSlug || d.destinationSlug, {
  message: "Provide a package or destination",
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10, "Tell us a little more (min 10 chars)").max(2000),
});

/* ----------------------------- admin --------------------------------- */

const imageListSchema = z.array(
  z.object({
    url: z.string().trim().min(1),
    alt: z.string().max(160).optional(),
  }),
);

export const destinationInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(90).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and dashes only"),
  tagline: z.string().max(140).optional(),
  city: z.string().trim().min(1).max(60),
  state: z.string().trim().min(1).max(60),
  country: z.string().trim().min(1).max(60),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  description: z.string().trim().min(20),
  overview: z.string().trim().min(20),
  bestTimeToVisit: z.string().trim().min(3),
  thingsToDo: z.array(z.string().trim().min(1)).min(1),
  attractions: z.array(z.object({ name: z.string().min(1), note: z.string().optional() })).min(1),
  travelInfo: z.object({
    howToReach: z.string().min(3),
    airport: z.string().optional(),
    railway: z.string().optional(),
    localTransport: z.string().min(3),
    language: z.string().min(2),
    currency: z.string().min(2),
  }),
  priceFrom: z.number().int().min(0),
  type: z.enum([
    "BEACH", "MOUNTAIN", "HILL_STATION", "HERITAGE", "WILDLIFE",
    "CITY", "ISLAND", "CULTURAL", "ADVENTURE",
  ]),
  tags: z.array(z.string().trim().min(1)),
  featured: z.boolean(),
  published: z.boolean(),
  images: imageListSchema,
});

export const itineraryDaySchema = z.object({
  dayNumber: z.number().int().min(1),
  title: z.string().trim().min(2),
  description: z.string().trim().min(5),
  meals: z.string().max(120).optional(),
  stay: z.string().max(120).optional(),
});

export const packageInputSchema = z.object({
  name: z.string().trim().min(2).max(110),
  slug: z.string().trim().min(2).max(110).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and dashes only"),
  destinationId: z.string().min(1),
  categoryId: z.string().min(1),
  shortDescription: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20),
  pricePerPerson: z.number().int().min(0),
  originalPrice: z.number().int().min(0).nullable().optional(),
  childPrice: z.number().int().min(0).nullable().optional(),
  durationDays: z.number().int().min(1).max(60),
  durationNights: z.number().int().min(0).max(59).nullable().optional(),
  difficulty: z.enum(["EASY", "MODERATE", "CHALLENGING", "EXPERT"]),
  travelStyle: z.enum(["SOLO", "FAMILY", "FRIENDS", "COUPLE", "HONEYMOON"]).nullable().optional(),
  includes: z.array(z.string().trim().min(1)).min(1),
  excludes: z.array(z.string().trim().min(1)).min(1),
  accommodation: z.string().trim().min(3),
  cancellationPolicy: z.string().trim().min(10),
  minTravellers: z.number().int().min(1).max(10),
  maxTravellers: z.number().int().min(1).max(40).nullable().optional(),
  seatsTotal: z.number().int().min(1).max(200),
  featured: z.boolean(),
  published: z.boolean(),
  images: imageListSchema,
  itinerary: z.array(itineraryDaySchema).min(1),
  dates: z
    .array(
      z.object({
        date: z.string().min(4),
        seatsTotal: z.number().int().min(1).max(200),
        priceOverride: z.number().int().min(0).nullable().optional(),
      }),
    )
    .min(1),
});

export const couponInputSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,30}$/, "3–30 characters: letters, numbers, - or _"),
  description: z.string().trim().min(3).max(140),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.number().int().min(1),
  minOrderAmount: z.number().int().min(0),
  maxDiscount: z.number().int().min(0).nullable().optional(),
  validUntil: z.string().min(4),
  active: z.boolean(),
});

export const reviewModerationSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

export const userAdminSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
});

export const bookingStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED", "REJECTED"]).optional(),
  cancellationRequested: z.boolean().optional(),
  notes: z.string().max(500).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
export type DestinationInput = z.infer<typeof destinationInputSchema>;
export type PackageInput = z.infer<typeof packageInputSchema>;
