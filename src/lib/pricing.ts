import { prisma } from "./db";

/**
 * Server-side pricing engine.
 * The frontend NEVER dictates prices — everything is recomputed here
 * from database records at booking time and at payment time.
 */

export const TAX_RATE = 0.12; // 12% GST on tour packages (demo)
export const CHILD_DISCOUNT = 0.5; // children pay 50% (or package childPrice)

export type PricingResult = {
  basePrice: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  couponCode?: string;
  perAdult: number;
  perChild: number;
};

export type CouponRow = {
  code: string;
  description: string;
  type: "PERCENT" | "FLAT";
  value: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  validFrom: Date;
  validUntil: Date;
  active: boolean;
  usageLimit: number | null;
  usedCount: number;
};

export function adultUnitPrice(pkg: {
  pricePerPerson: number;
  priceOverride?: number | null;
}, travelDate?: { priceOverride?: number | null } | null): number {
  return travelDate?.priceOverride ?? pkg.pricePerPerson;
}

export function childUnitPrice(
  pricePerPerson: number,
  childPrice?: number | null,
): number {
  if (childPrice != null) return childPrice;
  return Math.round(pricePerPerson * CHILD_DISCOUNT);
}

export function computeDiscount(
  coupon: CouponRow,
  basePlusTax: number,
): number {
  if (!coupon.active) return 0;
  const now = Date.now();
  if (now < coupon.validFrom.getTime() || now > coupon.validUntil.getTime()) return 0;
  if (basePlusTax < coupon.minOrderAmount) return 0;
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) return 0;

  let discount =
    coupon.type === "PERCENT"
      ? Math.round((basePlusTax * coupon.value) / 100)
      : coupon.value;
  if (coupon.maxDiscount != null) discount = Math.min(discount, coupon.maxDiscount);
  return Math.min(discount, basePlusTax);
}

/** Computes the full price breakdown for a booking request. */
export function computePricing(input: {
  perAdult: number;
  perChild: number;
  adults: number;
  children: number;
  coupon?: CouponRow | null;
}): PricingResult {
  const basePrice =
    input.perAdult * input.adults + input.perChild * input.children;
  const taxAmount = Math.round(basePrice * TAX_RATE);
  const discountAmount = input.coupon
    ? computeDiscount(input.coupon, basePrice + taxAmount)
    : 0;
  return {
    basePrice,
    taxAmount,
    discountAmount,
    totalAmount: Math.max(0, basePrice + taxAmount - discountAmount),
    couponCode: discountAmount > 0 ? input.coupon?.code : undefined,
    perAdult: input.perAdult,
    perChild: input.perChild,
  };
}

/** Validates a coupon against a cart amount. Returns null when invalid. */
export async function findValidCoupon(
  code: string,
  amount: number,
): Promise<{ coupon: CouponRow | null; reason?: string }> {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon) return { coupon: null, reason: "This coupon does not exist." };
  if (!coupon.active) return { coupon: null, reason: "This coupon is no longer active." };
  const now = Date.now();
  if (now < coupon.validFrom.getTime())
    return { coupon: null, reason: "This coupon is not valid yet." };
  if (now > coupon.validUntil.getTime())
    return { coupon: null, reason: "This coupon has expired." };
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit)
    return { coupon: null, reason: "This coupon has been fully redeemed." };
  if (amount < coupon.minOrderAmount)
    return {
      coupon: null,
      reason: `This coupon requires a minimum order of ₹${coupon.minOrderAmount.toLocaleString("en-IN")}.`,
    };
  return { coupon };
}
