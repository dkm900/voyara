import { handleApi, ok, fail, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { userAdminSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** PATCH /api/admin/users/[id] — change role / deactivate / reactivate. */
export const PATCH = handleApi(async (req, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  const input = userAdminSchema.parse(await readJson(req));

  if (id === admin.id && input.isActive === false) {
    return fail("You cannot deactivate your own account.", 400);
  }
  if (id === admin.id && input.role === "CUSTOMER") {
    return fail("You cannot remove your own admin role.", 400);
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return fail("User not found.", 404);

  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(input.role ? { role: input.role } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    select: { id: true, role: true, isActive: true },
  });
  return ok({ user: updated });
});
