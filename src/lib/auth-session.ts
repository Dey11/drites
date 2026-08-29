import { headers } from "next/headers";
import { cache } from "react";

import { auth } from "@/lib/auth";

/** Returns the authenticated Drites user for the current request, if present. */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session?.user ?? null;
});

/** Returns the current user or throws before a protected server write. */
export async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  return user;
}
