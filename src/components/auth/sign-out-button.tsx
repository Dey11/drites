"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";

import { Button } from "../ui/button";

export default function SignOutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="px-3 text-sm font-medium"
      disabled={isPending}
      onClick={handleSignOut}
    >
      {isPending ? "Signing out..." : "Sign out"}
    </Button>
  );
}
