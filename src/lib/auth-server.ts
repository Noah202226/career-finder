import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL?.trim() ?? "";
const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL?.trim() ?? "";

export const isConvexConfigured = Boolean(convexUrl && convexSiteUrl);

const nextJsAuth = isConvexConfigured
  ? convexBetterAuthNextJs({
      convexUrl,
      convexSiteUrl,
    })
  : null;

export async function getInitialAuthToken(): Promise<string | null> {
  if (!nextJsAuth) return null;
  try {
    const token = await nextJsAuth.getToken();
    return token ?? null;
  } catch {
    return null;
  }
}

export const authRouteHandler = nextJsAuth?.handler ?? null;
