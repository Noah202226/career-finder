import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireOrgMember } from "./lib/authz";

const stageValidator = v.union(
  v.literal("saved"),
  v.literal("applied"),
  v.literal("interview"),
  v.literal("offer"),
  v.literal("rejected"),
);

export const track = mutation({
  args: {
    organizationId: v.string(),
    jobId: v.id("jobs"),
    resumeId: v.optional(v.id("resumes")),
    stage: stageValidator,
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireOrgMember(ctx, args.organizationId);

    const job = await ctx.db.get("jobs", args.jobId);
    if (!job || job.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }

    if (args.resumeId) {
      const resume = await ctx.db.get("resumes", args.resumeId);
      if (!resume || resume.organizationId !== args.organizationId) {
        throw new ConvexError("NOT_FOUND");
      }
    }

    const existing = await ctx.db
      .query("applications")
      .withIndex("by_org_jobId", (q) =>
        q.eq("organizationId", args.organizationId).eq("jobId", args.jobId),
      )
      .first();

    if (existing) {
      await ctx.db.patch("applications", existing._id, {
        resumeId: args.resumeId ?? existing.resumeId,
        stage: args.stage,
        notes: args.notes || existing.notes,
        updatedAt: Date.now(),
      });
      return existing._id;
    }

    await ctx.db.patch("jobs", args.jobId, { isSaved: true });

    return await ctx.db.insert("applications", {
      organizationId: args.organizationId,
      createdByUserId: auth.userId,
      jobId: args.jobId,
      resumeId: args.resumeId,
      stage: args.stage,
      notes: args.notes,
      updatedAt: Date.now(),
    });
  },
});

export const updateStage = mutation({
  args: {
    organizationId: v.string(),
    applicationId: v.id("applications"),
    stage: stageValidator,
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("applications", args.applicationId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    await ctx.db.patch("applications", args.applicationId, {
      stage: args.stage,
      updatedAt: Date.now(),
    });
  },
});

export const updateNotes = mutation({
  args: {
    organizationId: v.string(),
    applicationId: v.id("applications"),
    notes: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("applications", args.applicationId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    await ctx.db.patch("applications", args.applicationId, {
      notes: args.notes,
      updatedAt: Date.now(),
    });
  },
});

export const updateResume = mutation({
  args: {
    organizationId: v.string(),
    applicationId: v.id("applications"),
    resumeId: v.id("resumes"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("applications", args.applicationId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    const resume = await ctx.db.get("resumes", args.resumeId);
    if (!resume || resume.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    await ctx.db.patch("applications", args.applicationId, {
      resumeId: args.resumeId,
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: {
    organizationId: v.string(),
    applicationId: v.id("applications"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("applications", args.applicationId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    await ctx.db.delete("applications", args.applicationId);
  },
});
