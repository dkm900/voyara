import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { couponInputSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = couponInputSchema.partial();

/** PATCH /api/admin/coupons/[id] */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const input = patchSchema.parse(await readJson(req));
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) return fail("Coupon not found.", 404);
  if (input.code && input.code !== existing.code) {
    const clash = await prisma.coupon.findUnique({ where: { code: input.code } });
    if (clash) return fail("That code already exists.", 409);
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      ...(input.code ? { code: input.code } : {}),
      ...(input.description ? { description: input.description } : {}),
      ...(input.type ? { type: input.type } : {}),
      ...(input.value != null ? { value: input.value } : {}),
      ...(input.minOrderAmount != null ? { minOrderAmount: input.minOrderAmount } : {}),
      ...(input.maxDiscount !== undefined ? { maxDiscount: input.maxDiscount } : {}),
      ...(input.validUntil ? { validUntil: new Date(input.validUntil) } : {}),
      ...(input.active !== undefined ? { active: input.active } : {}),
    },
  });
  return ok({ coupon: { id: coupon.id, code: coupon.code, active: coupon.active } });
});

/** DELETE /api/admin/coupons/[id] */
export const DELETE = handleApi(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const used = await prisma.booking.count({ where: { coupon: { id } } });
  if (used > 0) {
    // deactivate instead of breaking booking history FK
    await prisma.coupon.update({ where: { id }, data: { active: false } });
    return ok({ deactivated: true });
  }
  await prisma.coupon.delete({ where: { id } });
  return ok({ deleted: true });
});
