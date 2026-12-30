import type { ExperienceLevel, JobRecord } from "@/lib/types";

export type LiveJobSource = "OnlineJobs.ph" | "Jobicy" | "Arbeitnow";

export interface LiveJobListing extends JobRecord {
  source: LiveJobSource;
}

export interface LiveJobsResponse {
  jobs: LiveJobListing[];
  sources: Array<{
    name: LiveJobSource;
    count: number;
    ok: boolean;
  }>;
  fetchedAt: number;
}

const KNOWN_SKILLS: Array<{ label: string; pattern: RegExp }> = [
  { label: "TypeScript", pattern: /\btypescript\b/i },
  { label: "JavaScript", pattern: /\bjavascript\b/i },
  { label: "React", pattern: /\breact(?:\.js)?\b/i },
  { label: "Next.js", pattern: /\bnext\.?js\b/i },
  { label: "Node.js", pattern: /\bnode\.?js\b/i },
  { label: "Python", pattern: /\bpython\b/i },
  { label: "Go", pattern: /\bgolang\b|\bgo\b/i },
  { label: "Rust", pattern: /\brust\b/i },
  { label: "Java", pattern: /\bjava\b/i },
  { label: "C#", pattern: /\bc#|\b\.net\b/i },
  { label: "PHP", pattern: /\bphp\b|\blaravel\b/i },
  { label: "Ruby", pattern: /\bruby\b|\brails\b/i },
  { label: "SQL", pattern: /\bsql\b/i },
  { label: "PostgreSQL", pattern: /\bpostgres(?:ql)?\b/i },
  { label: "GraphQL", pattern: /\bgraphql\b/i },
  { label: "Tailwind CSS", pattern: /\btailwind\b/i },
  { label: "AWS", pattern: /\baws\b|amazon web services/i },
  { label: "Docker", pattern: /\bdocker\b/i },
  { label: "Kubernetes", pattern: /\bkubernetes\b|\bk8s\b/i },
  { label: "DevOps", pattern: /\bdevops\b|\bci\/cd\b/i },
  { label: "AI Agents", pattern: /\bai\b|\bllm\b|machine learning/i },
  { label: "Design Systems", pattern: /design systems?/i },
  { label: "Figma", pattern: /\bfigma\b/i },
  { label: "UX/UI", pattern: /\bui\/ux\b|\bux\b|\bproduct design\b/i },
  { label: "Product Management", pattern: /product manag/i },
  { label: "Marketing", pattern: /\bseo\b|\bgrowth\b|\bmarketing\b/i },
  { label: "Sales", pattern: /\bsales\b|\baccount executive\b|\bbdr\b/i },
  { label: "Customer Support", pattern: /customer (?:support|success)/i },
  { label: "Data Analytics", pattern: /data analy|\bbi\b|\btableau\b/i },
  { label: "QA / Testing", pattern: /\bqa\b|quality assurance|\bplaywright\b|\bcypress\b/i },
];

export function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#8211;|&ndash;/gi, "–")
    .replace(/&#8212;|&mdash;/gi, "—")
    .replace(/\s+/g, " ")
    .trim();
}

export function clampExcerpt(text: string, maxLen = 220): string {
  const cleaned = stripHtml(text);
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen).replace(/\s+\S*$/, "")}…`;
}

export function inferExperienceLevel(
  levelHint: string | undefined,
  title: string,
): ExperienceLevel {
  const combined = `${levelHint ?? ""} ${title}`.toLowerCase();
  if (/\bstaff\b|\bprincipal\b|\bdistinguished\b/.test(combined)) {
    return "staff";
  }
  if (/\blead\b|\bhead\b|\bdirector\b|\bvp\b|\bmanager\b/.test(combined)) {
    return "lead";
  }
  if (/\bsenior\b|\bsr\.?\b/.test(combined)) {
    return "senior";
  }
  return "mid";
}

export function extractSkills(
  rawTags: string[],
  title: string,
  description: string,
): string[] {
  const seen = new Map<string, string>();

  for (const tag of rawTags) {
    const cleaned = stripHtml(tag).trim();
    if (cleaned.length >= 2 && cleaned.length <= 28) {
      seen.set(cleaned.toLowerCase(), cleaned);
    }
  }

  const haystack = `${title} ${description}`;
  for (const item of KNOWN_SKILLS) {
    if (seen.size >= 8) break;
    if (item.pattern.test(haystack)) {
      seen.set(item.label.toLowerCase(), item.label);
    }
  }

  const result = Array.from(seen.values()).slice(0, 8);
  return result.length > 0 ? result : ["Remote Collaboration"];
}

export function formatPostedAgo(timestampMs: number): string {
  const diffMs = Math.max(0, Date.now() - timestampMs);
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  return `${Math.floor(days / 30)}mo ago`;
}
