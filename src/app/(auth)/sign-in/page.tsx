import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import AuthForm from "@/components/auth/auth-form";
import { H2 } from "@/components/typography/h2";
import { getCurrentUser } from "@/lib/auth-session";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to publish and interact on Drites.",
};

export default async function SignInPage() {
  if (await getCurrentUser()) {
    redirect("/posts");
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <section className="bg-brand-section w-full max-w-md rounded-xl p-6 shadow-md sm:p-8">
        <Link href="/" className="text-sm font-semibold">
          Drites.
        </Link>
        <H2 className="mt-6 text-balance">Welcome back</H2>
        <p className="mt-2 mb-8 text-sm leading-6 text-pretty text-slate-700">
          Sign in with the email and password attached to your Drites account.
        </p>
        <AuthForm mode="sign-in" />
      </section>
    </div>
  );
}
