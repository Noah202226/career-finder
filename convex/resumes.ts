import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireOrgMember } from "./lib/authz";

const experienceValidator = v.object({
  id: v.string(),
  role: v.string(),
  company: v.string(),
  period: v.string(),
  location: v.string(),
  highlights: v.array(v.string()),
});

const educationValidator = v.object({
  id: v.string(),
  degree: v.string(),
  school: v.string(),
  period: v.string(),
});

const templateValidator = v.union(
  v.literal("executive"),
  v.literal("modern"),
  v.literal("minimal"),
);

export const create = mutation({
  args: {
    organizationId: v.string(),
    title: v.optional(v.string()),
    targetRole: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const auth = await requireOrgMember(ctx, args.organizationId);

    const id = await ctx.db.insert("resumes", {
      organizationId: args.organizationId,
      createdByUserId: auth.userId,
      title: args.title?.trim() || "Untitled Tailored Resume",
      targetRole: args.targetRole?.trim() || "Product Engineer",
      template: "modern",
      fullName: auth.userName || "Jordan Rivera",
      headline: args.targetRole?.trim() || "Product Engineer",
      email: auth.userEmail || "jordan.rivera@example.com",
      phone: "+1 (415) 555-0194",
      location: "San Francisco, CA",
      website: "careerfinder.dev",
      summary:
        "Impact-focused engineer combining strong technical fundamentals with clear product intuition.",
      skills: ["TypeScript", "React", "Next.js", "Tailwind CSS"],
      experience: [
        {
          id: `exp-${Date.now()}`,
          role: "Senior Software Engineer",
          company: "Northstar Cloud",
          period: "2023 – Present",
          location: "Remote",
          highlights: [
            "Shipped customer-facing features end-to-end with measurable latency and conversion gains.",
          ],
        },
      ],
      education: [
        {
          id: `edu-${Date.now()}`,
          degree: "B.S. in Computer Science",
          school: "University of Washington",
          period: "2015 – 2019",
        },
      ],
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const update = mutation({
  args: {
    organizationId: v.string(),
    resumeId: v.id("resumes"),
    patch: v.object({
      title: v.optional(v.string()),
      targetRole: v.optional(v.string()),
      template: v.optional(templateValidator),
      fullName: v.optional(v.string()),
      headline: v.optional(v.string()),
      email: v.optional(v.string()),
      phone: v.optional(v.string()),
      location: v.optional(v.string()),
      website: v.optional(v.string()),
      summary: v.optional(v.string()),
      skills: v.optional(v.array(v.string())),
      experience: v.optional(v.array(experienceValidator)),
      education: v.optional(v.array(educationValidator)),
    }),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("resumes", args.resumeId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }

    await ctx.db.patch("resumes", args.resumeId, {
      ...args.patch,
      updatedAt: Date.now(),
    });
  },
});

export const duplicate = mutation({
  args: {
    organizationId: v.string(),
    resumeId: v.id("resumes"),
  },
  handler: async (ctx, args) => {
    const auth = await requireOrgMember(ctx, args.organizationId);
    const source = await ctx.db.get("resumes", args.resumeId);
    if (!source || source.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }

    return await ctx.db.insert("resumes", {
      organizationId: args.organizationId,
      createdByUserId: auth.userId,
      title: `${source.title} (Copy)`,
      targetRole: source.targetRole,
      template: source.template,
      fullName: source.fullName,
      headline: source.headline,
      email: source.email,
      phone: source.phone,
      location: source.location,
      website: source.website,
      summary: source.summary,
      skills: [...source.skills],
      experience: source.experience.map((e, i) => ({
        ...e,
        id: `exp-${Date.now()}-${i}`,
        highlights: [...e.highlights],
      })),
      education: source.education.map((ed, i) => ({
        ...ed,
        id: `edu-${Date.now()}-${i}`,
      })),
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: {
    organizationId: v.string(),
    resumeId: v.id("resumes"),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const existing = await ctx.db.get("resumes", args.resumeId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    await ctx.db.delete("resumes", args.resumeId);
  },
});

export const addSkill = mutation({
  args: {
    organizationId: v.string(),
    resumeId: v.id("resumes"),
    skill: v.string(),
  },
  handler: async (ctx, args) => {
    await requireOrgMember(ctx, args.organizationId);
    const cleaned = args.skill.trim();
    if (!cleaned) return;
    const existing = await ctx.db.get("resumes", args.resumeId);
    if (!existing || existing.organizationId !== args.organizationId) {
      throw new ConvexError("NOT_FOUND");
    }
    if (
      existing.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())
    ) {
      return;
    }
    await ctx.db.patch("resumes", args.resumeId, {
      skills: [...existing.skills, cleaned],
      updatedAt: Date.now(),
    });
  },
});
