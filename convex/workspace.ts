import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { authComponent } from "./auth";
import { requireOrgAdmin, requireOrgMember } from "./lib/authz";
import { seedOrganizationData } from "./lib/seed";

export const getWorkspaceData = query({
  args: {
    organizationId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await authComponent.safeGetAuthUser(ctx);
    if (!user) return null;

    let auth;
    try {
      auth = await requireOrgMember(ctx, args.organizationId);
    } catch {
      return null;
    }

    const [resumes, jobs, applications] = await Promise.all([
      ctx.db
        .query("resumes")
        .withIndex("by_org_updatedAt", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .order("desc")
        .take(100),
      ctx.db
        .query("jobs")
        .withIndex("by_org_createdAt", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .order("desc")
        .take(200),
      ctx.db
        .query("applications")
        .withIndex("by_org_stage", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .take(200),
    ]);

    return {
      role: auth.role,
      resumes,
      jobs,
      applications: applications.sort((a, b) => b.updatedAt - a.updatedAt),
    };
  },
});

export const ensureSeeded = mutation({
  args: {
    organizationId: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireOrgMember(ctx, args.organizationId);

    const existingResume = await ctx.db
      .query("resumes")
      .withIndex("by_org_updatedAt", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .first();

    const existingJob = await ctx.db
      .query("jobs")
      .withIndex("by_org_createdAt", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .first();

    if (existingResume || existingJob) {
      return { seeded: false };
    }

    await seedOrganizationData(
      ctx,
      args.organizationId,
      auth.userId,
      auth.userName,
      auth.userEmail,
    );
    return { seeded: true };
  },
});

export const resetDemoData = mutation({
  args: {
    organizationId: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireOrgAdmin(ctx, args.organizationId);

    const [apps, jobs, resumes] = await Promise.all([
      ctx.db
        .query("applications")
        .withIndex("by_org_stage", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .take(500),
      ctx.db
        .query("jobs")
        .withIndex("by_org_createdAt", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .take(500),
      ctx.db
        .query("resumes")
        .withIndex("by_org_updatedAt", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .take(500),
    ]);

    for (const app of apps) {
      await ctx.db.delete("applications", app._id);
    }
    for (const job of jobs) {
      await ctx.db.delete("jobs", job._id);
    }
    for (const resume of resumes) {
      await ctx.db.delete("resumes", resume._id);
    }

    await seedOrganizationData(
      ctx,
      args.organizationId,
      auth.userId,
      auth.userName,
      auth.userEmail,
    );

    return { reset: true };
  },
});
