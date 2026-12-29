"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  FileText,
  Kanban,
  Plus,
  Sparkles,
} from "lucide-react";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { computeJobMatch } from "@/lib/matching";
import { formatRelativeDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function OverviewPage() {
  const {
    state,
    activeResume,
    trackApplication,
    addSkillToActiveResume,
    setActiveResumeId,
  } = useCareerStore();

  const rankedJobs = React.useMemo(() => {
    return state.jobs
      .map((job) => ({
        job,
        match: computeJobMatch(job, activeResume),
      }))
      .sort((a, b) => b.match.score - a.match.score);
  }, [state.jobs, activeResume]);

  const highMatchCount = rankedJobs.filter((item) => item.match.score >= 60).length;
  const savedCount = state.jobs.filter((j) => j.isSaved).length;
  const interviewCount = state.applications.filter(
    (a) => a.stage === "interview",
  ).length;
  const offerCount = state.applications.filter((a) => a.stage === "offer").length;
  const appliedCount = state.applications.filter(
    (a) => a.stage === "applied",
  ).length;
  const activeAppsCount = appliedCount + interviewCount + offerCount;

  const kpis = [
    {
      label: "Tailored Resumes",
      value: state.resumes.length,
      detail: `Active: ${activeResume?.title ?? "None"}`,
      href: "/resumes",
      icon: FileText,
      iconTone: "bg-primary/10 text-primary",
    },
    {
      label: "Strong Matches (60%+)",
      value: highMatchCount,
      detail: `Out of ${state.jobs.length} tracked openings`,
      href: "/jobs",
      icon: Sparkles,
      iconTone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Active Applications",
      value: activeAppsCount,
      detail: `${interviewCount} interview • ${offerCount} offer`,
      href: "/tracker",
      icon: Kanban,
      iconTone: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    },
    {
      label: "Saved Roles",
      value: savedCount,
      detail: "Ready to tailor & submit",
      href: "/jobs",
      icon: Bookmark,
      iconTone: "bg-accent text-accent-foreground",
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Career Workspace
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tailor your resumes, discover high-match roles, and manage your
            application pipeline in realtime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/resumes">
            <Button variant="outline" size="md">
              <FileText className="h-4 w-4" aria-hidden="true" />
              Open Resume Builder
            </Button>
          </Link>
          <Link href="/jobs">
            <Button variant="primary" size="md">
              <Briefcase className="h-4 w-4" aria-hidden="true" />
              Explore Jobs
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card interactive className="h-full p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {kpi.label}
                  </span>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.iconTone}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2.5 text-2xl font-semibold tabular-nums tracking-tight">
                  {kpi.value}
                </p>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {kpi.detail}
                </p>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Top Matched Jobs */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Top Matched Roles</h2>
              <p className="truncate text-xs text-muted-foreground">
                Scored live against{" "}
                <span className="font-medium text-foreground">
                  {activeResume?.title ?? "your active resume"}
                </span>
              </p>
            </div>
            <Link
              href="/jobs"
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all jobs
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-3">
            {rankedJobs.slice(0, 4).map(({ job, match }) => {
              const existingApp = state.applications.find(
                (a) => a.jobId === job.id,
              );
              const barColor =
                match.score >= 75
                  ? "bg-emerald-500"
                  : match.score >= 50
                    ? "bg-primary"
                    : "bg-amber-500";

              return (
                <div
                  key={job.id}
                  className="flex flex-col justify-between gap-3.5 rounded-xl border border-border bg-background/60 p-4 transition-colors duration-150 hover:border-primary/35 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold tracking-tight">
                        {job.title}
                      </span>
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
                        {match.score}% match
                      </Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {job.company}
                      </span>{" "}
                      • {job.location} • {job.salaryRange}
                    </p>

                    {/* Match progress bar */}
                    <div className="flex items-center gap-2.5">
                      <div
                        role="progressbar"
                        aria-label={`${job.title} resume match`}
                        aria-valuenow={match.score}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 w-28 overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${match.score}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {match.matchedSkills.length}/
                        {match.matchedSkills.length + match.missingSkills.length}{" "}
                        skills
                      </span>
                    </div>

                    {match.missingSkills.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Add gap skill:
                        </span>
                        {match.missingSkills.slice(0, 3).map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => addSkillToActiveResume(skill)}
                            aria-label={`Add ${skill} to active resume`}
                            className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-muted-foreground transition-colors duration-150 hover:border-primary hover:bg-accent/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                          >
                            <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                            {skill}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        All key skills covered in your active resume
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {existingApp ? (
                      <Link
                        href="/tracker"
                        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Badge variant="accent" className="capitalize">
                          {existingApp.stage}
                        </Badge>
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          trackApplication(
                            job.id,
                            activeResume?.id ?? "",
                            "applied",
                            "Applied from Workspace Overview.",
                          )
                        }
                      >
                        Quick Track
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Resumes & Pipeline Sidebar */}
        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Your Resumes</h2>
              <Link
                href="/resumes"
                className="rounded-md px-1.5 py-0.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Edit
              </Link>
            </div>
            <div className="space-y-2.5">
              {state.resumes.map((resume) => {
                const isSelected = resume.id === activeResume?.id;
                return (
                  <button
                    key={resume.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveResumeId(resume.id)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                      isSelected
                        ? "border-primary bg-accent/60"
                        : "border-border hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {resume.title}
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {resume.template}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className="tabular-nums">{resume.skills.length}</span>{" "}
                      skills • Updated {formatRelativeDate(resume.updatedAt)}
                    </p>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Recent Pipeline</h2>
              <Link
                href="/tracker"
                className="rounded-md px-1.5 py-0.5 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Board
              </Link>
            </div>

            {state.applications.length > 0 ? (
              <div className="mb-3.5 grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-2 text-center">
                <div>
                  <p className="text-sm font-semibold tabular-nums">
                    {appliedCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Applied</p>
                </div>
                <div className="border-x border-border">
                  <p className="text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {interviewCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Interview</p>
                </div>
                <div>
                  <p className="text-sm font-semibold tabular-nums text-primary">
                    {offerCount}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Offer</p>
                </div>
              </div>
            ) : null}

            <div className="space-y-2.5">
              {state.applications.slice(0, 4).map((app) => {
                const job = state.jobs.find((j) => j.id === app.jobId);
                if (!job) return null;
                return (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{job.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {job.company}
                      </p>
                    </div>
                    <Badge
                      variant={
                        app.stage === "interview" || app.stage === "offer"
                          ? "success"
                          : "accent"
                      }
                      className="capitalize"
                    >
                      {app.stage}
                    </Badge>
                  </div>
                );
              })}
              {state.applications.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No applications tracked yet. Visit Job Finder to save or apply.
                </p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
