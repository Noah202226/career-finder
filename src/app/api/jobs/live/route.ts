import { NextResponse } from "next/server";
import {
  clampExcerpt,
  extractSkills,
  formatPostedAgo,
  inferExperienceLevel,
  stripHtml,
  type LiveJobListing,
  type LiveJobSource,
  type LiveJobsResponse,
} from "@/lib/live-jobs";
import { fetchOnlineJobsPh } from "@/lib/onlinejobs-ph";

interface JobicyRawJob {
  id: number | string;
  url: string;
  jobTitle: string;
  companyName: string;
  jobIndustry?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  annualSalaryMin?: number | string;
  annualSalaryMax?: number | string;
  salaryCurrency?: string;
}

interface ArbeitnowRawJob {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags: string[];
  job_types?: string[];
  location: string;
  created_at: number;
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 7000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "CareerFinder/1.0 (+https://career-finder-murex.vercel.app)",
      },
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function formatJobicySalary(job: JobicyRawJob): string {
  const min = Number(job.annualSalaryMin);
  const max = Number(job.annualSalaryMax);
  const currency = job.salaryCurrency || "USD";
  const prefix = currency === "USD" ? "$" : `${currency} `;
  if (Number.isFinite(min) && min > 0 && Number.isFinite(max) && max > 0) {
    return `${prefix}${Math.round(min / 1000)}k – ${prefix}${Math.round(max / 1000)}k`;
  }
  if (Number.isFinite(min) && min > 0) {
    return `From ${prefix}${Math.round(min / 1000)}k`;
  }
  return "Competitive (see listing)";
}

async function fetchJobicy(query: string): Promise<LiveJobListing[]> {
  const params = new URLSearchParams({ count: "30" });
  if (query) {
    params.set("tag", query);
  }
  const data = await fetchJsonWithTimeout<{ jobs?: JobicyRawJob[] }>(
    `https://jobicy.com/api/v2/remote-jobs?${params.toString()}`,
  );

  return (data.jobs ?? []).map((job) => {
    const title = stripHtml(job.jobTitle || "Remote Role");
    const company = stripHtml(job.companyName || "Company");
    const excerpt = clampExcerpt(job.jobExcerpt || job.jobDescription || "");
    const createdAt = job.pubDate ? Date.parse(job.pubDate) || Date.now() : Date.now();
    const rawTags = Array.isArray(job.jobIndustry) ? job.jobIndustry : [];

    return {
      id: `live-jobicy-${job.id}`,
      source: "Jobicy",
      title,
      company,
      location: stripHtml(job.jobGeo || "Worldwide Remote"),
      workMode: "remote",
      salaryRange: formatJobicySalary(job),
      experienceLevel: inferExperienceLevel(job.jobLevel, title),
      skills: extractSkills(rawTags, title, excerpt),
      description: excerpt || "Remote role fetched live from Jobicy.",
      applyUrl: job.url,
      postedLabel: formatPostedAgo(createdAt),
      isSaved: false,
      createdAt,
    };
  });
}

async function fetchArbeitnow(): Promise<LiveJobListing[]> {
  const data = await fetchJsonWithTimeout<{ data?: ArbeitnowRawJob[] }>(
    "https://www.arbeitnow.com/api/job-board-api",
  );

  const remoteOnly = (data.data ?? []).filter((job) => job.remote);
  return remoteOnly.slice(0, 40).map((job) => {
    const title = stripHtml(job.title || "Remote Role");
    const company = stripHtml(job.company_name || "Company");
    const excerpt = clampExcerpt(job.description || "");
    const createdAt = job.created_at ? job.created_at * 1000 : Date.now();
    const rawTags = Array.isArray(job.tags) ? job.tags : [];

    return {
      id: `live-arbeitnow-${job.slug}`,
      source: "Arbeitnow",
      title,
      company,
      location: stripHtml(job.location || "Remote"),
      workMode: "remote",
      salaryRange: "Listed on posting",
      experienceLevel: inferExperienceLevel(undefined, title),
      skills: extractSkills(rawTags, title, excerpt),
      description: excerpt || "Remote role fetched live from Arbeitnow.",
      applyUrl: job.url,
      postedLabel: formatPostedAgo(createdAt),
      isSaved: false,
      createdAt,
    };
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";
  const sourceFilter = (searchParams.get("source") || "all").toLowerCase();

  const tasks: Array<{
    name: LiveJobSource;
    promise: Promise<LiveJobListing[]>;
  }> = [];

  if (
    sourceFilter === "all" ||
    sourceFilter === "onlinejobs.ph" ||
    sourceFilter === "onlinejobsph"
  ) {
    tasks.push({ name: "OnlineJobs.ph", promise: fetchOnlineJobsPh(query) });
  }
  if (sourceFilter === "all" || sourceFilter === "jobicy") {
    tasks.push({ name: "Jobicy", promise: fetchJobicy(query) });
  }
  if (sourceFilter === "all" || sourceFilter === "arbeitnow") {
    tasks.push({ name: "Arbeitnow", promise: fetchArbeitnow() });
  }

  const settled = await Promise.allSettled(tasks.map((t) => t.promise));

  const sources: LiveJobsResponse["sources"] = [];
  const combined: LiveJobListing[] = [];

  settled.forEach((result, idx) => {
    const sourceName = tasks[idx]?.name ?? "Jobicy";
    if (result.status === "fulfilled") {
      sources.push({ name: sourceName, count: result.value.length, ok: true });
      combined.push(...result.value);
    } else {
      sources.push({ name: sourceName, count: 0, ok: false });
    }
  });

  // Deduplicate by normalized title + company
  const dedupedMap = new Map<string, LiveJobListing>();
  for (const job of combined) {
    const key = `${job.title.toLowerCase()}|${job.company.toLowerCase()}`;
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, job);
    }
  }

  let jobs = Array.from(dedupedMap.values());

  // Apply keyword filter across all sources
  if (query) {
    const q = query.toLowerCase();
    jobs = jobs.filter((job) =>
      [job.title, job.company, job.location, job.description, ...job.skills]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }

  jobs.sort((a, b) => b.createdAt - a.createdAt);

  const payload: LiveJobsResponse = {
    jobs,
    sources,
    fetchedAt: Date.now(),
  };

  return NextResponse.json(payload);
}
