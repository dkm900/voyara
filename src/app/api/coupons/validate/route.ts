import { handleApi, ok, fail, readJson } from "@/lib/api";
import { couponValidateSchema } from "@/lib/validation";
import { computeDiscount, findValidCoupon } from "@/lib/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/coupons/validate — live coupon check against an amount. */
export const POST = handleApi(async (req) => {
  const input = couponValidateSchema.parse(await readJson(req));
  const { coupon, reason } = await findValidCoupon(input.code, input.amount);
  if (!coupon) return fail(reason ?? "Invalid coupon.", 422);

  const discount = computeDiscount(coupon, input.amount);
  return ok({
    code: coupon.code,
    description: coupon.description,
    type: coupon.type,
    value: coupon.value,
    discount,
  });
});
