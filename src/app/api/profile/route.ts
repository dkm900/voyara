import { handleApi, ok, fail, readJson } from "@/lib/api";
import { passwordChangeSchema, profileSchema } from "@/lib/validation";
import { prisma } from "@/lib/db";
import { requireUser, verifyPassword, hashPassword } from "@/lib/auth";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("profile"), data: profileSchema }),
  z.object({ kind: z.literal("password"), data: passwordChangeSchema }),
]);

/** PATCH /api/profile — update personal details or change password. */
export const PATCH = handleApi(async (req) => {
  const user = await requireUser();
  const input = patchSchema.parse(await readJson(req));

  if (input.kind === "profile") {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name: input.data.name, phone: input.data.phone ?? null },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });
    return ok({ user: updated });
  }

  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row) return fail("Account not found.", 404);
  if (!(await verifyPassword(input.data.currentPassword, row.passwordHash))) {
    return fail("Your current password is incorrect.", 400, [
      { field: "currentPassword", message: "Incorrect password" },
    ]);
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(input.data.newPassword) },
  });
  return ok({ changed: true });
});
