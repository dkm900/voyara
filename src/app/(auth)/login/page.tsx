import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { TokenRestore } from "@/components/auth/TokenRestore";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <AuthLayout
      image="/images/dest-kashmir.jpg"
      caption="Shikara mornings on Dal Lake — Kashmir"
    >
      <Suspense fallback={null}>
        <TokenRestore />
        <AuthForm mode="login" />
      </Suspense>
    </AuthLayout>
  );
}
