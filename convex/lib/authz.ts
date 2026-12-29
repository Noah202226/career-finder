import { ConvexError } from "convex/values";
import { components } from "../_generated/api";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { authComponent } from "../auth";

export type OrgRole = "owner" | "admin" | "member";

export interface AuthorizedOrgContext {
  userId: string;
  userEmail: string;
  userName: string;
  organizationId: string;
  role: OrgRole;
}

export async function requireOrgMember(
  ctx: QueryCtx | MutationCtx,
  organizationId: string,
): Promise<AuthorizedOrgContext> {
  if (!organizationId.trim()) {
    throw new ConvexError("ORGANIZATION_REQUIRED");
  }

  const user = await authComponent.safeGetAuthUser(ctx);
  if (!user) {
    throw new ConvexError("UNAUTHORIZED");
  }

  const userId = String(user._id);

  const member = (await ctx.runQuery(components.betterAuth.adapter.findOne, {
    model: "member",
    where: [
      { field: "organizationId", value: organizationId },
      { field: "userId", value: userId },
    ],
  })) as { role?: string } | null;

  if (!member) {
    throw new ConvexError("FORBIDDEN");
  }

  const rawRole = member.role ?? "member";
  const role: OrgRole =
    rawRole === "owner" || rawRole === "admin" ? rawRole : "member";

  return {
    userId,
    userEmail: user.email,
    userName: user.name,
    organizationId,
    role,
  };
}

export async function requireOrgAdmin(
  ctx: QueryCtx | MutationCtx,
  organizationId: string,
): Promise<AuthorizedOrgContext> {
  const auth = await requireOrgMember(ctx, organizationId);
  if (auth.role !== "owner" && auth.role !== "admin") {
    throw new ConvexError("ADMIN_REQUIRED");
  }
  return auth;
}
