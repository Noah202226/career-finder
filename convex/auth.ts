import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth, type BetterAuthOptions } from "better-auth/minimal";
import { magicLink, organization } from "better-auth/plugins";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import authConfig from "./auth.config";
import authSchema from "./betterAuth/schema";
import { sendTransactionalEmail } from "./lib/email";

const siteUrl = process.env.SITE_URL || "http://localhost:3000";

function getTrustedOrigins(): string[] {
  const extraOrigins = (process.env.TRUSTED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return Array.from(
    new Set([
      siteUrl,
      "http://localhost:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3000",
      "https://career-finder-murex.vercel.app",
      "https://*.vercel.app",
      ...extraOrigins,
    ]),
  );
}

function resolveRequestOrigin(
  source?: { headers?: Headers; request?: Request } | Request,
): string {
  const headers =
    source && "headers" in source && source.headers
      ? source.headers
      : source && "request" in source
        ? source.request?.headers
        : undefined;

  const candidates: string[] = [];
  const originHeader = headers?.get("origin")?.trim();
  if (originHeader) candidates.push(originHeader);

  const refererHeader = headers?.get("referer")?.trim();
  if (refererHeader) candidates.push(refererHeader);

  const forwardedHost = headers?.get("x-forwarded-host")?.trim();
  if (forwardedHost) {
    const proto =
      headers?.get("x-forwarded-proto")?.trim() ||
      (forwardedHost.startsWith("localhost") ||
      forwardedHost.startsWith("127.0.0.1")
        ? "http"
        : "https");
    candidates.push(`${proto}://${forwardedHost}`);
  }

  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate);
      if (
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname.endsWith(".vercel.app") ||
        getTrustedOrigins().includes(parsed.origin)
      ) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed candidate
    }
  }
  return siteUrl;
}

export const authComponent = createClient<DataModel, typeof authSchema>(
  components.betterAuth,
  {
    local: {
      schema: authSchema,
    },
  },
);

export const createAuthOptions = (
  ctx: GenericCtx<DataModel>,
): BetterAuthOptions => {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const trustedOrigins = getTrustedOrigins();

  return {
    baseURL: siteUrl,
    trustedOrigins,
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    ...(googleClientId && googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
            },
          },
        }
      : {}),
    plugins: [
      convex({ authConfig }),
      magicLink({
        expiresIn: 60 * 15,
        async sendMagicLink({ email, url, token }, request) {
          const activeOrigin = resolveRequestOrigin(request);
          let callbackURL = "/";
          try {
            const parsed = new URL(url);
            callbackURL = parsed.searchParams.get("callbackURL") || "/";
          } catch {
            // Default to workspace root
          }

          // Use an interstitial page so email security scanners / link prefetchers
          // never consume the single-use verification token on automated GET requests.
          const resolvedUrl = `${activeOrigin}/magic-link/verify?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent(callbackURL)}`;

          await sendTransactionalEmail({
            to: email,
            subject: "Sign in to Career Finder",
            html: `<p>Click the link below to sign in to your Career Finder workspace (valid for 15 minutes):</p><p><a href="${resolvedUrl}">Sign in to Career Finder</a></p><p>If you didn't request this link, you can safely ignore this email.</p>`,
            text: `Sign in to Career Finder (valid for 15 minutes): ${resolvedUrl}`,
            devFallbackLabel: "Magic Link Sign-In",
            devFallbackUrl: resolvedUrl,
          });
        },
      }),
      organization({
        allowUserToCreateOrganization: true,
        creatorRole: "owner",
        async sendInvitationEmail(data, request) {
          const activeOrigin = resolveRequestOrigin(request);
          const inviteUrl = `${activeOrigin}/accept-invite/${data.id}`;
          await sendTransactionalEmail({
            to: data.email,
            subject: `You're invited to join ${data.organization.name} on Career Finder`,
            html: `<p>${data.inviter.user.name} invited you to join <strong>${data.organization.name}</strong> as a <strong>${data.role}</strong>.</p><p><a href="${inviteUrl}">Accept Invitation</a></p>`,
            text: `${data.inviter.user.name} invited you to join ${data.organization.name}. Accept here: ${inviteUrl}`,
            devFallbackLabel: `Workspace Invitation (${data.organization.name})`,
            devFallbackUrl: inviteUrl,
          });
        },
      }),
    ],
  };
};

export const createAuth = (ctx: GenericCtx<DataModel>) => {
  return betterAuth(createAuthOptions(ctx));
};

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return await authComponent.safeGetAuthUser(ctx);
  },
});

export const getAuthCapabilities = query({
  args: {},
  handler: async () => {
    return {
      googleEnabled: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      ),
      resendEnabled: Boolean(process.env.RESEND_API_KEY),
    };
  },
});

export const getPasswordStatus = query({
  args: {},
  handler: async (ctx) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return { hasPassword: false };

    const account = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
      model: "account",
      where: [
        { field: "userId", value: String(user._id) },
        { field: "providerId", value: "credential" },
      ],
    })) as { password?: string | null } | null;

    return {
      hasPassword: Boolean(account?.password),
    };
  },
});

export const setAccountPassword = mutation({
  args: {
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    if (args.newPassword.length < 8) {
      throw new ConvexError("Password must be at least 8 characters.");
    }

    const { auth, headers } = await authComponent.getAuth(createAuth, ctx);
    await auth.api.setPassword({
      body: { newPassword: args.newPassword },
      headers,
    });

    return { ok: true };
  },
});
