import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireOrgMember } from "./lib/authz";

export const create = mutation({
  args: {
    organizationId: v.string(),
    title: v.string(),
    company: v.string(),
    location: v.string(),
    workMode: v.union(
      v.literal("remote"),
      v.literal("hybrid"),
      v.literal("onsite"),
    ),
    salaryRange: v.string(),
    experienceLevel: v.union(
      v.literal("mid"),
      v.literal("senior"),
      v.literal("staff"),
      v.literal("lead"),
    ),
    skills: v.array(v.string()),
    description: v.string(),
    applyUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireOrgMember(ctx, args.organizationId);
    return await ctx.db.insert("jobs", {
      organizationId: args.organizationId,
      createdByUserId: auth.userId,
      title: args.title,
      company: args.company,
      location: args.location,
      workMode: args.workMode,
      salaryRange: args.salaryRange,
      experienceLevel: args.experienceLevel,
      skills: args.skills,
      description: args.description,
      applyUrl: args.applyUrl,
      postedLabel: "Just now",
      isSaved: true,
      createdAt: Date.now(),
    });
  },
});

export const toggleSave = mutation({
  args: {
    organizationId: v.string(),
    jobId: v.id("jobs"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("jobs", args.jobId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    await ctx.db.patch("jobs", args.jobId, {
      isSaved: !existing.isSaved,
    });
  },
});

export const remove = mutation({
  args: {
    organizationId: v.string(),
    jobId: v.id("jobs"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("jobs", args.jobId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }

    const relatedApps = await ctx.db
      .query("applications")
      .withIndex("by_org_jobId", (q) =>
        q.eq("organizationId", args.organizationId).eq("jobId", args.jobId),
      )
      .take(50);

    for (const app of relatedApps) {
      await ctx.db.delete("applications", app._id);
    }

    await ctx.db.delete("jobs", args.jobId);
  },
});
