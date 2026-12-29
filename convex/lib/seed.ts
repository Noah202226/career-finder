import type { MutationCtx } from "../_generated/server";

export async function seedOrganizationData(
  ctx: MutationCtx,
  organizationId: string,
  userId: string,
  userName: string,
  userEmail: string,
) {
  const now = Date.now();
  const displayName = userName || "Jordan Rivera";
  const displayEmail = userEmail || "jordan.rivera@example.com";

  const resume1Id = await ctx.db.insert("resumes", {
    organizationId,
    createdByUserId: userId,
    title: "Staff Frontend / Full-Stack Engineer",
    targetRole: "Staff Frontend Engineer",
    template: "modern",
    fullName: displayName,
    headline: "Staff Full-Stack Engineer • React, Next.js, TypeScript & Realtime Systems",
    email: displayEmail,
    phone: "+1 (415) 555-0194",
    location: "San Francisco, CA (Open to Remote)",
    website: "careerfinder.dev",
    summary:
      "Product-minded Staff Engineer with 8+ years building high-throughput web applications, design systems, and realtime collaborative workspaces. Led frontend platform migrations that cut P95 page latency by 54% and doubled activation.",
    skills: [
      "TypeScript",
      "React",
      "Next.js",
      "Tailwind CSS",
      "Node.js",
      "Convex",
      "PostgreSQL",
      "GraphQL",
      "Design Systems",
      "Web Performance",
    ],
    experience: [
      {
        id: "exp-1",
        role: "Staff Frontend Engineer",
        company: "Northstar Cloud",
        period: "2023 – Present",
        location: "Remote",
        highlights: [
          "Architected a multi-tenant Next.js App Router workspace serving 180k+ monthly active developers.",
          "Built a shared headless component library on Base UI + Tailwind v4, reducing UI regressions by 62%.",
          "Migrated polling dashboards to realtime subscriptions, cutting API egress costs by 41%.",
        ],
      },
      {
        id: "exp-2",
        role: "Senior Full-Stack Engineer",
        company: "Relay Labs",
        period: "2020 – 2023",
        location: "San Francisco, CA",
        highlights: [
          "Owned end-to-end hiring pipeline analytics and collaborative document editor in React and TypeScript.",
          "Improved Lighthouse performance score from 64 to 97 across core marketing and app surfaces.",
        ],
      },
    ],
    education: [
      {
        id: "edu-1",
        degree: "B.S. in Computer Science",
        school: "University of Washington",
        period: "2015 – 2019",
      },
    ],
    updatedAt: now - 1000 * 60 * 18,
  });

  await ctx.db.insert("resumes", {
    organizationId,
    createdByUserId: userId,
    title: "Founding Product Engineer (AI Tools)",
    targetRole: "Founding Product Engineer",
    template: "executive",
    fullName: displayName,
    headline: "Founding Product Engineer • AI Workflows, TypeScript & Full-Stack Velocity",
    email: displayEmail,
    phone: "+1 (415) 555-0194",
    location: "San Francisco, CA",
    website: "careerfinder.dev",
    summary:
      "Builder who thrives from 0 to 1, pairing sharp UI craft with pragmatic backend architecture to ship AI-native developer and productivity tools.",
    skills: [
      "TypeScript",
      "Next.js",
      "React",
      "AI Agents",
      "Convex",
      "Tailwind CSS",
      "Python",
      "Product Strategy",
    ],
    experience: [
      {
        id: "exp-3",
        role: "Staff Frontend Engineer",
        company: "Northstar Cloud",
        period: "2023 – Present",
        location: "Remote",
        highlights: [
          "Prototyped and shipped AI-assisted workflow builder from concept to $1.4M ARR in 5 months.",
          "Partnered directly with design and enterprise customers to iterate weekly on core UX.",
        ],
      },
    ],
    education: [
      {
        id: "edu-2",
        degree: "B.S. in Computer Science",
        school: "University of Washington",
        period: "2015 – 2019",
      },
    ],
    updatedAt: now - 1000 * 60 * 60 * 24,
  });

  const job1Id = await ctx.db.insert("jobs", {
    organizationId,
    createdByUserId: userId,
    title: "Staff Frontend Engineer, Workspace",
    company: "Linearity",
    location: "Remote (US / EU)",
    workMode: "remote",
    salaryRange: "$195k – $235k + equity",
    experienceLevel: "staff",
    skills: [
      "TypeScript",
      "React",
      "Next.js",
      "Design Systems",
      "Web Performance",
      "Realtime Sync",
    ],
    description:
      "Lead architecture for a keyboard-first collaborative SaaS workspace with instant local-first feel and sub-50ms interactions.",
    applyUrl: "https://example.com/jobs/linearity-staff-fe",
    postedLabel: "2 days ago",
    isSaved: true,
    createdAt: now - 1000 * 60 * 60 * 48,
  });

  const job2Id = await ctx.db.insert("jobs", {
    organizationId,
    createdByUserId: userId,
    title: "Senior Full-Stack Product Engineer",
    company: "Verve AI",
    location: "San Francisco, CA",
    workMode: "hybrid",
    salaryRange: "$180k – $215k + equity",
    experienceLevel: "senior",
    skills: [
      "TypeScript",
      "Next.js",
      "React",
      "Convex",
      "Tailwind CSS",
      "AI Agents",
    ],
    description:
      "Own customer-facing AI workflow orchestration, realtime dashboards, and rapid product experiments with direct founder collaboration.",
    applyUrl: "https://example.com/jobs/verve-fullstack",
    postedLabel: "1 day ago",
    isSaved: true,
    createdAt: now - 1000 * 60 * 60 * 24,
  });

  await ctx.db.insert("jobs", {
    organizationId,
    createdByUserId: userId,
    title: "Design Systems Lead Engineer",
    company: "Arcadia FinTech",
    location: "New York, NY",
    workMode: "hybrid",
    salaryRange: "$185k – $220k",
    experienceLevel: "lead",
    skills: [
      "TypeScript",
      "React",
      "Tailwind CSS",
      "Design Systems",
      "Accessibility",
      "Figma",
    ],
    description:
      "Evolve our accessible headless component platform used by 40+ product engineers across web and embedded surfaces.",
    applyUrl: "https://example.com/jobs/arcadia-ds",
    postedLabel: "4 days ago",
    isSaved: false,
    createdAt: now - 1000 * 60 * 60 * 96,
  });

  await ctx.db.insert("jobs", {
    organizationId,
    createdByUserId: userId,
    title: "Senior Frontend Engineer, Developer Experience",
    company: "CloudScale",
    location: "Remote (North America)",
    workMode: "remote",
    salaryRange: "$170k – $200k",
    experienceLevel: "senior",
    skills: [
      "TypeScript",
      "React",
      "Next.js",
      "Node.js",
      "GraphQL",
      "Web Performance",
    ],
    description:
      "Build fast deployment observability dashboards, log viewers, and CLI-connected web tools for cloud engineering teams.",
    applyUrl: "https://example.com/jobs/cloudscale-dx",
    postedLabel: "5 days ago",
    isSaved: false,
    createdAt: now - 1000 * 60 * 60 * 120,
  });

  await ctx.db.insert("applications", {
    organizationId,
    createdByUserId: userId,
    jobId: job1Id,
    resumeId: resume1Id,
    stage: "interview",
    notes: "Hiring manager screen completed. System design round scheduled for Thursday.",
    updatedAt: now - 1000 * 60 * 60 * 5,
  });

  await ctx.db.insert("applications", {
    organizationId,
    createdByUserId: userId,
    jobId: job2Id,
    resumeId: resume1Id,
    stage: "applied",
    notes: "Submitted tailored resume highlighting realtime Convex + Next.js projects.",
    updatedAt: now - 1000 * 60 * 60 * 16,
  });
}
