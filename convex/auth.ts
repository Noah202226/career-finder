import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth, type BetterAuthOptions } from "better-auth/minimal";
import { magicLink, organization } from "better-auth/plugins";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import authConfig from "./auth.config";
import authSchema from "./betterAuth/schema";
import { sendTransactionalEmail } from "./lib/email";

const siteUrl = process.env.SITE_URL || "http://localhost:3000";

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

  return {
    baseURL: siteUrl,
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
        async sendMagicLink({ email, url }) {
          await sendTransactionalEmail({
            to: email,
            subject: "Sign in to Career Finder",
            html: `<p>Click the link below to sign in to your Career Finder workspace:</p><p><a href="${url}">Sign in to Career Finder</a></p><p>If you didn't request this link, you can safely ignore this email.</p>`,
            text: `Sign in to Career Finder: ${url}`,
            devFallbackLabel: "Magic Link Sign-In",
            devFallbackUrl: url,
          });
        },
      }),
      organization({
        allowUserToCreateOrganization: true,
        creatorRole: "owner",
        async sendInvitationEmail(data) {
          const inviteUrl = `${siteUrl}/accept-invite/${data.id}`;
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
