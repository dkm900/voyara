import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { TokenRestore } from "@/components/auth/TokenRestore";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <AuthLayout
      image="/images/dest-bali.jpg"
      caption="Terraced mornings in Ubud — Bali"
    >
      <Suspense fallback={null}>
        <TokenRestore />
        <AuthForm mode="register" />
      </Suspense>
    </AuthLayout>
  );
}
