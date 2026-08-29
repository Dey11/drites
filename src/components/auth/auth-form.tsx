"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { authClient } from "@/lib/auth-client";

import { Button } from "../ui/button";
import { Input } from "../ui/input";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsPending(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    const result = isSignUp
      ? await authClient.signUp.email({
          name: String(formData.get("name") ?? ""),
          username: String(formData.get("username") ?? ""),
          email,
          password,
        })
      : await authClient.signIn.email({
          email,
          password,
          rememberMe: true,
        });

    if (result.error) {
      setError(
        isSignUp
          ? "That email or username is unavailable. Check your details and try again."
          : "The email or password is incorrect."
      );
      setIsPending(false);
      return;
    }

    router.push("/posts");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {isSignUp ? (
        <>
          <Field label="Name" name="name" autoComplete="name" />
          <Field
            label="Username"
            name="username"
            autoComplete="username"
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_.]+"
            hint="3–30 characters. Use letters, numbers, underscores, or dots."
          />
        </>
      ) : null}

      <Field label="Email" name="email" type="email" autoComplete="email" />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        minLength={12}
        maxLength={128}
        hint={isSignUp ? "Use at least 12 characters." : undefined}
      />

      {isSignUp ? (
        <p className="text-sm leading-6 text-slate-700">
          Email verification and password recovery are not available yet. Use an
          address you control and save your password.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm leading-6 text-red-700">
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={isPending}
        className="min-h-10 transition-transform duration-150 active:scale-[0.96]"
      >
        {isPending
          ? isSignUp
            ? "Creating account..."
            : "Signing in..."
          : isSignUp
            ? "Create account"
            : "Sign in"}
      </Button>

      <p className="text-center text-sm text-slate-700">
        {isSignUp ? "Already have an account?" : "New to Drites?"}{" "}
        <Link
          href={isSignUp ? "/sign-in" : "/sign-up"}
          className="font-semibold underline underline-offset-4"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}

type FieldProps = {
  autoComplete: string;
  hint?: string;
  label: string;
  maxLength?: number;
  minLength?: number;
  name: string;
  pattern?: string;
  type?: "email" | "password" | "text";
};

function Field({
  autoComplete,
  hint,
  label,
  maxLength,
  minLength,
  name,
  pattern,
  type = "text",
}: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        minLength={minLength}
        maxLength={maxLength}
        pattern={pattern}
        required
        className="bg-brand-section"
      />
      {hint ? <p className="text-xs leading-5 text-slate-700">{hint}</p> : null}
    </div>
  );
}
