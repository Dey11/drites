import { z } from "zod";

const configuredAppUrl =
  process.env.APP_URL ??
  (process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : undefined);

const appUrlResult = z.url().safeParse(configuredAppUrl);

if (!appUrlResult.success) {
  throw new Error(
    "APP_URL must be an absolute URL, for example https://drites.sdey.me."
  );
}

const parsedAppUrl = new URL(appUrlResult.data);

if (
  !["http:", "https:"].includes(parsedAppUrl.protocol) ||
  parsedAppUrl.username ||
  parsedAppUrl.password ||
  parsedAppUrl.pathname !== "/" ||
  parsedAppUrl.search ||
  parsedAppUrl.hash
) {
  throw new Error("APP_URL must contain only an HTTP(S) origin.");
}

export const appUrl = parsedAppUrl.origin;

export function absoluteUrl(pathname = "/") {
  return new URL(pathname, `${appUrl}/`).toString();
}
