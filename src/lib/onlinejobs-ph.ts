import {
  clampExcerpt,
  extractSkills,
  formatPostedAgo,
  inferExperienceLevel,
  stripHtml,
  type LiveJobListing,
} from "@/lib/live-jobs";

const ONLINEJOBS_BASE_URL = "https://www.onlinejobs.ph";

function parseUtcTimestamp(raw: string | undefined): number {
  if (!raw) return Date.now();
  const normalized = raw.trim().replace(" ", "T");
  const withZone = /Z$|[+-]\d{2}:?\d{2}$/.test(normalized)
    ? normalized
    : `${normalized}Z`;
  const parsed = Date.parse(withZone);
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export function parseOnlineJobsPhHtml(html: string): LiveJobListing[] {
  const results: LiveJobListing[] = [];
  const seenSlugs = new Set<string>();

  // Each job card begins with <a href="/jobseekers/job/..." ...> wrapping div.jobpost-cat-box
  const cardRegex =
    /<a\s+href="(\/jobseekers\/job\/([^"]+))"[^>]*>\s*<div[^>]*class="[^"]*jobpost-cat-box[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/a>/gi;

  let match: RegExpExecArray | null = cardRegex.exec(html);
  while (match !== null) {
    const relativePath = match[1] ?? "";
    const slug = match[2] ?? "";
    const cardHtml = match[3] ?? "";

    if (!slug || seenSlugs.has(slug)) {
      match = cardRegex.exec(html);
      continue;
    }
    seenSlugs.add(slug);

    // Extract title & optional employment type badge from <h4>...</h4>
    const h4Match = /<h4[^>]*>([\s\S]*?)<\/h4>/i.exec(cardHtml);
    const h4Inner = h4Match?.[1] ?? "";
    const jobTypeMatch = /<span[^>]*class="[^"]*badge[^"]*"[^>]*>([\s\S]*?)<\/span>/i.exec(
      h4Inner,
    );
    const jobType = jobTypeMatch ? stripHtml(jobTypeMatch[1] ?? "") : "";
    const title = stripHtml(h4Inner.replace(/<span[\s\S]*?<\/span>/gi, ""));

    if (!title) {
      match = cardRegex.exec(html);
      continue;
    }

    // Extract UTC timestamp (data-temp-2) and optional employer name from the meta <p>
    const metaMatch = /<p[^>]*class="[^"]*fs-13[^"]*"[^>]*>([\s\S]*?)<\/p>/i.exec(
      cardHtml,
    );
    const metaTag = metaMatch?.[0] ?? "";
    const metaInner = metaMatch?.[1] ?? "";
    const utcMatch = /data-temp-2="([^"]+)"/i.exec(metaTag);
    const postedFallbackMatch = /Posted on\s+([0-9\-:\s]+)/i.exec(metaInner);
    const createdAt = parseUtcTimestamp(
      utcMatch?.[1] ?? postedFallbackMatch?.[1],
    );

    const employerCandidate = stripHtml(
      metaInner
        .replace(/<em[\s\S]*?<\/em>/gi, "")
        .replace(/[•|·]/g, " "),
    );
    const company =
      employerCandidate.length >= 2 && employerCandidate.length <= 80
        ? employerCandidate
        : "OnlineJobs.ph Employer";

    // Extract salary from <dd class="col">...</dd>
    const salaryMatch = /<dd[^>]*class="[^"]*col[^"]*"[^>]*>([\s\S]*?)<\/dd>/i.exec(
      cardHtml,
    );
    const rawSalary = salaryMatch ? stripHtml(salaryMatch[1] ?? "") : "";
    const salaryRange =
      rawSalary && rawSalary.toUpperCase() !== "TBA"
        ? rawSalary
        : "Listed on posting";

    // Extract description excerpt from <div class="desc ...">...</div>
    const descMatch = /<div[^>]*class="[^"]*desc[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(
      cardHtml,
    );
    const descHtml = (descMatch?.[1] ?? "").replace(
      /<a[^>]*>[\s\S]*?See More[\s\S]*?<\/a>/gi,
      "",
    );
    const description =
      clampExcerpt(descHtml, 230) ||
      "Remote online role fetched live from OnlineJobs.ph.";

    // Extract skill tags from <div class="job-tag">...</div>
    const tagBlockMatch = /<div[^>]*class="[^"]*job-tag[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(
      cardHtml,
    );
    const rawTags: string[] = [];
    if (tagBlockMatch?.[1]) {
      const badgeRegex = /<a[^>]*class=['"][^'"]*badge[^'"]*['"][^>]*>([\s\S]*?)<\/a>/gi;
      let tagMatch: RegExpExecArray | null = badgeRegex.exec(tagBlockMatch[1]);
      while (tagMatch !== null) {
        const tagText = stripHtml(tagMatch[1] ?? "");
        if (tagText) rawTags.push(tagText);
        tagMatch = badgeRegex.exec(tagBlockMatch[1]);
      }
    }

    const location = jobType
      ? `Remote (PH / Worldwide) • ${jobType}`
      : "Remote (PH / Worldwide)";

    results.push({
      id: `live-ojph-${slug}`,
      source: "OnlineJobs.ph",
      title,
      company,
      location,
      workMode: "remote",
      salaryRange,
      experienceLevel: inferExperienceLevel(jobType, title),
      skills: extractSkills(rawTags, title, description),
      description,
      applyUrl: `${ONLINEJOBS_BASE_URL}${relativePath}`,
      postedLabel: formatPostedAgo(createdAt),
      isSaved: false,
      createdAt,
    });

    match = cardRegex.exec(html);
  }

  return results;
}

export async function fetchOnlineJobsPh(
  query: string,
): Promise<LiveJobListing[]> {
  const url = query
    ? `${ONLINEJOBS_BASE_URL}/jobseekers/jobsearch?jobkeyword=${encodeURIComponent(query)}`
    : `${ONLINEJOBS_BASE_URL}/jobseekers/jobsearch`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent":
          "Mozilla/5.0 (compatible; CareerFinder/1.0; +https://career-finder-murex.vercel.app)",
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      throw new Error(`OnlineJobs.ph HTTP ${res.status}`);
    }

    const html = await res.text();
    return parseOnlineJobsPhHtml(html);
  } finally {
    clearTimeout(timer);
  }
}
