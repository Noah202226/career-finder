"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { computeJobMatch } from "@/lib/matching";
import type { ExperienceLevel, WorkMode } from "@/lib/types";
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

  const [query, setQuery] = React.useState("");
  const [workMode, setWorkMode] = React.useState<"all" | WorkMode>("all");
  const [savedOnly, setSavedOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<"match" | "newest">("match");
  const [dialogOpen, setDialogOpen] = React.useState(false);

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

  const hasActiveFilters =
    query.trim().length > 0 || workMode !== "all" || savedOnly;

  function resetFilters() {
    setQuery("");
    setWorkMode("all");
    setSavedOnly(false);
  }

  const filteredJobs = React.useMemo(() => {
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
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Job Finder</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter curated roles, inspect live skill gaps against{" "}
            <span className="font-medium text-foreground">
              {activeResume?.title ?? "your active resume"}
            </span>
            , and track applications in one click.
          </p>
        </div>

        <DialogRoot open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button variant="primary" size="md">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Job Listing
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
                    onChange={(e) => setJobWorkMode(e.target.value as WorkMode)}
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
              placeholder="Search by role, company, or skill (e.g. Next.js, Design Systems, Convex)..."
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
            {(["all", "remote", "hybrid", "onsite"] as const).map((mode) => (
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
            ))}

            <Button
              size="sm"
              variant={savedOnly ? "primary" : "outline"}
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((prev) => !prev)}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </Button>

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
            Showing <strong className="text-foreground">{filteredJobs.length}</strong>{" "}
            of {state.jobs.length} roles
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

      {/* Job Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {filteredJobs.map(({ job, match }) => {
          const trackedApp = state.applications.find((a) => a.jobId === job.id);
          const totalSkills =
            match.matchedSkills.length + match.missingSkills.length;
          const barColor =
            match.score >= 75
              ? "bg-emerald-500"
              : match.score >= 50
                ? "bg-primary"
                : "bg-amber-500";

          return (
            <Card
              key={job.id}
              interactive
              className="flex flex-col justify-between p-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold tracking-tight">
                        {job.title}
                      </h2>
                      <Badge
                        variant={
                          match.score >= 75
                            ? "success"
                            : match.score >= 50
                              ? "accent"
                              : "warning"
                        }
                        className="tabular-nums"
                      >
                        <Sparkles
                          className="mr-1 h-3 w-3"
                          aria-hidden="true"
                        />
                        {match.score}% match
                      </Badge>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {job.company}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {job.location}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span className="capitalize">{job.workMode}</span>
                      <span aria-hidden="true">•</span>
                      <span>{job.salaryRange}</span>
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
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
                  </div>
                </div>

                {/* Match bar */}
                <div className="flex items-center gap-2.5">
                  <div
                    role="progressbar"
                    aria-label={`${job.title} match score`}
                    aria-valuenow={match.score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${match.score}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                    {match.matchedSkills.length}/{totalSkills} skills matched
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {job.description}
                </p>

                {/* Skills with live match indicator */}
                <div className="flex flex-wrap gap-1.5">
                  {match.matchedSkills.map((skill) => (
                    <Badge key={skill} variant="success">
                      <Check className="mr-1 h-3 w-3" aria-hidden="true" />
                      {skill}
                    </Badge>
                  ))}
                  {match.missingSkills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => addSkillToActiveResume(skill)}
                      aria-label={`Add ${skill} to active resume`}
                      title="Click to add this skill to your active resume"
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-0.5 text-xs text-muted-foreground transition-colors duration-150 hover:border-primary hover:bg-accent/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                <span className="text-xs text-muted-foreground">
                  Posted {job.postedLabel} • Level:{" "}
                  <span className="capitalize">{job.experienceLevel}</span>
                </span>
                <div className="flex items-center gap-2">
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
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {filteredJobs.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-semibold">No matching jobs found</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Try clearing your filters or add a new custom job listing.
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
    </div>
  );
}
