import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  resumes: defineTable({
    organizationId: v.string(),
    createdByUserId: v.string(),
    title: v.string(),
    targetRole: v.string(),
    template: v.union(
      v.literal("executive"),
      v.literal("modern"),
      v.literal("minimal"),
    ),
    fullName: v.string(),
    headline: v.string(),
    email: v.string(),
    phone: v.string(),
    location: v.string(),
    website: v.string(),
    summary: v.string(),
    skills: v.array(v.string()),
    experience: v.array(
      v.object({
        id: v.string(),
        role: v.string(),
        company: v.string(),
        period: v.string(),
        location: v.string(),
        highlights: v.array(v.string()),
      }),
    ),
    education: v.array(
      v.object({
        id: v.string(),
        degree: v.string(),
        school: v.string(),
        period: v.string(),
      }),
    ),
    updatedAt: v.number(),
  })
    .index("by_updatedAt", ["updatedAt"])
    .index("by_org_updatedAt", ["organizationId", "updatedAt"]),

  jobs: defineTable({
    organizationId: v.string(),
    createdByUserId: v.string(),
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
    postedLabel: v.string(),
    isSaved: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_org_createdAt", ["organizationId", "createdAt"]),

  applications: defineTable({
    organizationId: v.string(),
    createdByUserId: v.string(),
    jobId: v.id("jobs"),
    resumeId: v.optional(v.id("resumes")),
    stage: v.union(
      v.literal("saved"),
      v.literal("applied"),
      v.literal("interview"),
      v.literal("offer"),
      v.literal("rejected"),
    ),
    notes: v.string(),
    updatedAt: v.number(),
  })
    .index("by_stage", ["stage"])
    .index("by_jobId", ["jobId"])
    .index("by_org_stage", ["organizationId", "stage"])
    .index("by_org_jobId", ["organizationId", "jobId"]),
});
