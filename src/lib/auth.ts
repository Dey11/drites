import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { betterAuth } from "better-auth/minimal";

import { appUrl } from "@/lib/app-url";
import { prisma } from "@/lib/prisma";

const isProductionBuild = process.env.NEXT_PHASE === "phase-production-build";
const secret =
  process.env.BETTER_AUTH_SECRET ??
  (isProductionBuild
    ? "drites-build-only-secret-not-used-at-runtime"
    : undefined);

if (!secret) {
  throw new Error("BETTER_AUTH_SECRET is required to initialize auth.");
}

/**
 * Owns Drites authentication configuration and persistence. Application code
 * should read identity through `auth-session.ts`, not through this adapter.
 */
export const auth = betterAuth({
  appName: "Drites",
  baseURL: appUrl,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret,
  trustedOrigins: [appUrl],
  user: {
    modelName: "User",
    additionalFields: {
      username: {
        type: "string",
        required: true,
        input: true,
      },
    },
  },
  session: {
    modelName: "Session",
  },
  account: {
    modelName: "Account",
  },
  verification: {
    modelName: "Verification",
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    requireEmailVerification: false,
  },
  advanced: {
    database: {
      joins: true,
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const username = user.username;

          if (
            typeof username !== "string" ||
            !/^[a-zA-Z0-9_.]{3,30}$/.test(username)
          ) {
            throw new APIError("BAD_REQUEST", {
              message:
                "Username must be 3 to 30 letters, numbers, underscores, or dots.",
            });
          }

          return {
            data: {
              ...user,
              username: username.toLowerCase(),
            },
          };
        },
      },
    },
  },
});
