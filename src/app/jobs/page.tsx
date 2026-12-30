"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { computeJobMatch } from "@/lib/matching";
import type { LiveJobListing, LiveJobsResponse } from "@/lib/live-jobs";
import type { ExperienceLevel, WorkMode } from "@/lib/types";
import { JobMatchCard } from "@/components/jobs/job-match-card";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DialogContent,
  DialogRoot,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function JobsPage() {
  const {
    state,
    activeResume,
    addJob,
    toggleSaveJob,
    deleteJob,
    trackApplication,
    addSkillToActiveResume,
  } = useCareerStore();

  const [viewMode, setViewMode] = React.useState<"live" | "workspace">("live");
  const [query, setQuery] = React.useState("");
  const [workMode, setWorkMode] = React.useState<"all" | WorkMode>("all");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<"match" | "newest">("match");
  const [liveSource, setLiveSource] = React.useState<
    "all" | "onlinejobs.ph" | "jobicy" | "arbeitnow"
  >("all");
  const [dialogOpen, setDialogOpen] = React.useState(false);

  // Live remote jobs state
  const [liveJobs, setLiveJobs] = React.useState<LiveJobListing[]>([]);
  const [liveSourcesMeta, setLiveSourcesMeta] = React.useState<
    LiveJobsResponse["sources"]
  >([]);
  const [liveLoading, setLiveLoading] = React.useState(true);
  const [liveError, setLiveError] = React.useState<string | null>(null);
  const [liveFetchedAt, setLiveFetchedAt] = React.useState<number | null>(null);

  // Add Job Form state
  const [title, setTitle] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [location, setLocation] = React.useState("Remote (US)");
  const [jobWorkMode, setJobWorkMode] = React.useState<WorkMode>("remote");
  const [salaryRange, setSalaryRange] = React.useState("$160k – $195k");
  const [experienceLevel, setExperienceLevel] =
    React.useState<ExperienceLevel>("senior");
  const [skillsText, setSkillsText] = React.useState(
    "TypeScript, React, Next.js, Tailwind CSS",
  );
  const [description, setDescription] = React.useState("");
  const [applyUrl, setApplyUrl] = React.useState("");

  const fetchLiveJobs = React.useCallback(async () => {
    setLiveLoading(true);
    setLiveError(null);
    try {
      const res = await fetch("/api/jobs/live");
      if (!res.ok) {
        throw new Error(`Could not fetch live remote jobs (${res.status})`);
      }
      const data = (await res.json()) as LiveJobsResponse;
      setLiveJobs(data.jobs);
      setLiveSourcesMeta(data.sources);
      setLiveFetchedAt(data.fetchedAt);
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? err.message
          : "Could not reach remote job boards right now.",
      );
    } finally {
      setLiveLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchLiveJobs();
  }, [fetchLiveJobs]);

  const savedWorkspaceKeys = React.useMemo(() => {
    const keys = new Set<string>();
    for (const job of state.jobs) {
      keys.add(`${job.title.toLowerCase()}|${job.company.toLowerCase()}`);
      if (job.applyUrl) keys.add(job.applyUrl.toLowerCase());
    }
    return keys;
  }, [state.jobs]);

  const hasActiveFilters =
    viewMode === "live"
      ? query.trim().length > 0 || liveSource !== "all"
      : query.trim().length > 0 || workMode !== "all" || savedOnly;

  function resetFilters() {
    setQuery("");
    setWorkMode("all");
    setSavedOnly(false);
    setLiveSource("all");
  }

  const filteredWorkspaceJobs = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.jobs
      .map((job) => ({
        job,
        match: computeJobMatch(job, activeResume),
      }))
      .filter(({ job }) => {
        if (savedOnly && !job.isSaved) return false;
        if (workMode !== "all" && job.workMode !== workMode) return false;
        if (!q) return true;
        const haystack = [
          job.title,
          job.company,
          job.location,
          job.description,
          ...job.skills,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === "match") return b.match.score - a.match.score;
        return b.job.createdAt - a.job.createdAt;
      });
  }, [state.jobs, activeResume, query, workMode, savedOnly, sortBy]);

  const filteredLiveJobs = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return liveJobs
      .map((job) => ({
        job,
        match: computeJobMatch(job, activeResume),
      }))
      .filter(({ job }) => {
        if (
          liveSource !== "all" &&
          job.source.toLowerCase() !== liveSource
        ) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          job.title,
          job.company,
          job.location,
          job.description,
          job.source,
          ...job.skills,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === "match") return b.match.score - a.match.score;
        return b.job.createdAt - a.job.createdAt;
      });
  }, [liveJobs, activeResume, query, liveSource, sortBy]);

  function handleSaveLiveJob(job: LiveJobListing) {
    addJob({
      title: job.title,
      company: job.company,
      location: job.location,
      workMode: job.workMode,
      salaryRange: job.salaryRange,
      experienceLevel: job.experienceLevel,
      skills: job.skills,
      description: job.description,
      applyUrl: job.applyUrl,
    });
  }

  function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !company.trim()) return;
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    addJob({
      title: title.trim(),
      company: company.trim(),
      location: location.trim() || "Remote",
      workMode: jobWorkMode,
      salaryRange: salaryRange.trim() || "Competitive",
      experienceLevel,
      skills: skills.length > 0 ? skills : ["TypeScript", "React"],
      description:
        description.trim() ||
        "Custom saved opening added to your Career Finder workspace.",
      applyUrl: applyUrl.trim() || "https://example.com/apply",
    });

    setTitle("");
    setCompany("");
    setDescription("");
    setApplyUrl("");
    setDialogOpen(false);
    setViewMode("workspace");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Job Finder</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Discover real remote jobs from legit job boards, scored live against{" "}
            <span className="font-medium text-foreground">
              {activeResume?.title ?? "your active resume"}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode === "live" ? (
            <Button
              variant="outline"
              size="md"
              disabled={liveLoading}
              onClick={() => void fetchLiveJobs()}
            >
              <RefreshCw
                className={`h-4 w-4 ${liveLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh Feed
            </Button>
          ) : null}

          <DialogRoot open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger
              render={
                <Button variant="primary" size="md">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Custom Job
                </Button>
              }
            />
            <DialogContent
              title="Add Job Listing"
              description="Save an external role to score it against your resumes and track it in your pipeline."
            >
              <form onSubmit={handleCreateJob} className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-medium">
                    <span>Role Title *</span>
                    <Input
                      required
                      placeholder="Senior Frontend Engineer"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium">
                    <span>Company *</span>
                    <Input
                      required
                      placeholder="Acme Corp"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs font-medium">
                    <span>Location</span>
                    <Input
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium">
                    <span>Work Mode</span>
                    <select
                      value={jobWorkMode}
                      onChange={(e) =>
                        setJobWorkMode(e.target.value as WorkMode)
                      }
                      className="flex h-9 w-full rounded-lg border border-border bg-card px-2.5 text-sm text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">Onsite</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs font-medium">
                    <span>Level</span>
                    <select
                      value={experienceLevel}
                      onChange={(e) =>
                        setExperienceLevel(e.target.value as ExperienceLevel)
                      }
                      className="flex h-9 w-full rounded-lg border border-border bg-card px-2.5 text-sm text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="mid">Mid</option>
                      <option value="senior">Senior</option>
                      <option value="staff">Staff</option>
                      <option value="lead">Lead</option>
                    </select>
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1 text-xs font-medium">
                    <span>Salary Range</span>
                    <Input
                      value={salaryRange}
                      onChange={(e) => setSalaryRange(e.target.value)}
                    />
                  </label>
                  <label className="space-y-1 text-xs font-medium">
                    <span>Posting URL</span>
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={applyUrl}
                      onChange={(e) => setApplyUrl(e.target.value)}
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-medium">
                  <span>Key Skills (comma-separated)</span>
                  <Input
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                  />
                </label>

                <label className="block space-y-1 text-xs font-medium">
                  <span>Role Summary</span>
                  <Textarea
                    placeholder="Key responsibilities, team focus, or interview notes..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    Save Listing
                  </Button>
                </div>
              </form>
            </DialogContent>
          </DialogRoot>
        </div>
      </div>

      {/* Mode Switcher: Live Remote Feed vs Workspace Saved Jobs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted/60 p-1">
          <button
            type="button"
            aria-pressed={viewMode === "live"}
            onClick={() => setViewMode("live")}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === "live"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Live Remote Jobs
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums">
              {liveJobs.length}
            </span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "workspace"}
            onClick={() => setViewMode("workspace")}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              viewMode === "workspace"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            Workspace Jobs
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums">
              {state.jobs.length}
            </span>
          </button>
        </div>

        {viewMode === "live" && liveSourcesMeta.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span>Sources:</span>
            {liveSourcesMeta.map((src) => (
              <Badge
                key={src.name}
                variant={src.ok ? "outline" : "warning"}
                className="tabular-nums"
              >
                {src.name} ({src.count})
              </Badge>
            ))}
            {liveFetchedAt ? (
              <span>
                Updated{" "}
                {new Date(liveFetchedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Filter Bar */}
      <Card className="space-y-3 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <label htmlFor="job-search-input" className="sr-only">
              Search jobs by role, company, or skill
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="job-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by role, company, or skill (e.g. React, Python, Design, Marketing)..."
              className="pl-9 pr-9"
            />
            {query.length > 0 ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {viewMode === "live" ? (
              (["all", "onlinejobs.ph", "jobicy", "arbeitnow"] as const).map(
                (src) => (
                  <Button
                    key={src}
                    size="sm"
                    variant={liveSource === src ? "primary" : "outline"}
                    aria-pressed={liveSource === src}
                    onClick={() => setLiveSource(src)}
                    className={src === "onlinejobs.ph" ? "" : "capitalize"}
                  >
                    {src === "all"
                      ? "All Boards"
                      : src === "onlinejobs.ph"
                        ? "OnlineJobs.ph"
                        : src}
                  </Button>
                ),
              )
            ) : (
              <>
                {(["all", "remote", "hybrid", "onsite"] as const).map(
                  (mode) => (
                    <Button
                      key={mode}
                      size="sm"
                      variant={workMode === mode ? "primary" : "outline"}
                      aria-pressed={workMode === mode}
                      onClick={() => setWorkMode(mode)}
                      className="capitalize"
                    >
                      {mode}
                    </Button>
                  ),
                )}

                <Button
                  size="sm"
                  variant={savedOnly ? "primary" : "outline"}
                  aria-pressed={savedOnly}
                  onClick={() => setSavedOnly((prev) => !prev)}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  Saved
                </Button>
              </>
            )}

            <select
              aria-label="Sort jobs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "match" | "newest")}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="match">Sort: Best Match</option>
              <option value="newest">Sort: Newest</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs text-muted-foreground">
          <span role="status" aria-live="polite" className="tabular-nums">
            {viewMode === "live" ? (
              <>
                Showing{" "}
                <strong className="text-foreground">
                  {filteredLiveJobs.length}
                </strong>{" "}
                of {liveJobs.length} live remote openings
              </>
            ) : (
              <>
                Showing{" "}
                <strong className="text-foreground">
                  {filteredWorkspaceJobs.length}
                </strong>{" "}
                of {state.jobs.length} workspace roles
              </>
            )}
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-md px-1.5 py-0.5 font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              Clear all filters
            </button>
          ) : null}
        </div>
      </Card>

      {/* LIVE REMOTE JOBS VIEW */}
      {viewMode === "live" ? (
        liveError ? (
          <Card className="p-8 text-center">
            <p className="text-sm font-semibold text-destructive">{liveError}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void fetchLiveJobs()}
              className="mt-4"
            >
              Try Again
            </Button>
          </Card>
        ) : liveLoading && liveJobs.length === 0 ? (
          <Card className="flex items-center justify-center gap-2.5 p-12 text-sm text-muted-foreground">
            <Loader2
              className="h-4 w-4 animate-spin text-primary"
              aria-hidden="true"
            />
            Fetching live remote jobs from OnlineJobs.ph, Jobicy & Arbeitnow...
          </Card>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredLiveJobs.map(({ job, match }) => {
                const alreadySaved =
                  savedWorkspaceKeys.has(
                    `${job.title.toLowerCase()}|${job.company.toLowerCase()}`,
                  ) || savedWorkspaceKeys.has(job.applyUrl.toLowerCase());

                return (
                  <JobMatchCard
                    key={job.id}
                    job={job}
                    match={match}
                    sourceLabel={job.source}
                    onAddMissingSkill={addSkillToActiveResume}
                    footerActions={
                      <>
                        {alreadySaved ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setViewMode("workspace")}
                          >
                            <BookmarkCheck
                              className="h-3.5 w-3.5 text-primary"
                              aria-hidden="true"
                            />
                            In Workspace
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSaveLiveJob(job)}
                          >
                            <Bookmark
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Save to Workspace
                          </Button>
                        )}
                        <a
                          href={job.applyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Apply
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      </>
                    }
                  />
                );
              })}
            </div>

            {filteredLiveJobs.length === 0 ? (
              <Card className="p-10 text-center">
                <p className="text-sm font-semibold">
                  No live remote jobs match your filter
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try another keyword or clear your filters to browse all live
                  postings.
                </p>
                {hasActiveFilters ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                    className="mt-4"
                  >
                    Reset filters
                  </Button>
                ) : null}
              </Card>
            ) : null}
          </>
        )
      ) : (
        /* WORKSPACE SAVED JOBS VIEW */
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredWorkspaceJobs.map(({ job, match }) => {
              const trackedApp = state.applications.find(
                (a) => a.jobId === job.id,
              );

              return (
                <JobMatchCard
                  key={job.id}
                  job={job}
                  match={match}
                  showWorkMode
                  onAddMissingSkill={addSkillToActiveResume}
                  headerActions={
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-pressed={job.isSaved}
                        onClick={() => toggleSaveJob(job.id)}
                        aria-label={job.isSaved ? "Unsave job" : "Save job"}
                      >
                        {job.isSaved ? (
                          <BookmarkCheck
                            className="h-4 w-4 text-primary"
                            aria-hidden="true"
                          />
                        ) : (
                          <Bookmark
                            className="h-4 w-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteJob(job.id)}
                        aria-label={`Remove ${job.title}`}
                      >
                        <Trash2
                          className="h-4 w-4 text-muted-foreground hover:text-destructive"
                          aria-hidden="true"
                        />
                      </Button>
                    </>
                  }
                  footerActions={
                    <>
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Listing
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      {trackedApp ? (
                        <Link href="/tracker">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="capitalize"
                          >
                            Tracked: {trackedApp.stage}
                          </Button>
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            trackApplication(
                              job.id,
                              activeResume?.id ?? "",
                              "applied",
                              `Applied using ${activeResume?.title ?? "active resume"}.`,
                            )
                          }
                        >
                          Apply & Track
                        </Button>
                      )}
                    </>
                  }
                />
              );
            })}
          </div>

          {filteredWorkspaceJobs.length === 0 ? (
            <Card className="p-10 text-center">
              <p className="text-sm font-semibold">No matching jobs found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Save roles from the Live Remote Jobs tab or add a custom job
                listing.
              </p>
              {hasActiveFilters ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                  className="mt-4"
                >
                  Reset filters
                </Button>
              ) : null}
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
