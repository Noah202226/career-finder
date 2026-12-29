"use client";

import * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  ExternalLink,
  FileText,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCareerStore } from "@/components/providers/career-store-provider";
import { computeJobMatch } from "@/lib/matching";
import type { ApplicationStage } from "@/lib/types";
import { cn, formatRelativeDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const STAGES: Array<{ id: ApplicationStage; label: string }> = [
  { id: "saved", label: "Saved" },
  { id: "applied", label: "Applied" },
  { id: "interview", label: "Interview" },
  { id: "offer", label: "Offer" },
  { id: "rejected", label: "Archived" },
];

export default function TrackerPage() {
  const {
    state,
    updateApplicationStage,
    updateApplicationNotes,
    updateApplicationResume,
    deleteApplication,
  } = useCareerStore();

  const [stageFilter, setStageFilter] = React.useState<
    "all" | ApplicationStage
  >("all");

  const visibleApps = React.useMemo(() => {
    return state.applications.filter((app) =>
      stageFilter === "all" ? true : app.stage === stageFilter,
    );
  }, [state.applications, stageFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Application Tracker
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track every role from Saved to Offer, link the exact tailored
            resume, and capture interview prep notes.
          </p>
        </div>
        <Link href="/jobs">
          <Button variant="primary" size="md">
            <Briefcase className="h-4 w-4" aria-hidden="true" />
            Find More Jobs
          </Button>
        </Link>
      </div>

      {/* Pipeline Stage Overview Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          aria-pressed={stageFilter === "all"}
          onClick={() => setStageFilter("all")}
          className={cn(
            "rounded-xl border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
            stageFilter === "all"
              ? "border-primary bg-accent/65"
              : "border-border bg-card hover:bg-muted/50",
          )}
        >
          <p className="text-xs font-medium text-muted-foreground">All</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">
            {state.applications.length}
          </p>
        </button>

        {STAGES.map((stage) => {
          const count = state.applications.filter(
            (a) => a.stage === stage.id,
          ).length;
          const isSelected = stageFilter === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setStageFilter(stage.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                isSelected
                  ? "border-primary bg-accent/65"
                  : "border-border bg-card hover:bg-muted/50",
              )}
            >
              <p className="text-xs font-medium text-muted-foreground">
                {stage.label}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{count}</p>
            </button>
          );
        })}
      </div>

      {/* Application Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {visibleApps.map((app) => {
          const job = state.jobs.find((j) => j.id === app.jobId);
          if (!job) return null;
          const linkedResume =
            state.resumes.find((r) => r.id === app.resumeId) ??
            state.resumes[0];
          const match = computeJobMatch(job, linkedResume);

          return (
            <Card key={app.id} interactive className="space-y-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold tracking-tight">
                      {job.title}
                    </h2>
                    <Badge
                      variant={
                        app.stage === "interview" || app.stage === "offer"
                          ? "success"
                          : app.stage === "rejected"
                            ? "outline"
                            : "accent"
                      }
                      className="capitalize"
                    >
                      {app.stage}
                    </Badge>
                    <Badge variant="outline" className="tabular-nums">
                      <Sparkles
                        className="mr-1 h-3 w-3 text-primary"
                        aria-hidden="true"
                      />
                      {match.score}% match
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {job.company}
                    </span>{" "}
                    • {job.location} • Updated{" "}
                    {formatRelativeDate(app.updatedAt)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={job.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${job.title} listing`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteApplication(app.id)}
                    aria-label={`Remove ${job.title} application`}
                  >
                    <Trash2
                      className="h-4 w-4 text-muted-foreground hover:text-destructive"
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium">
                  <span className="text-muted-foreground">Pipeline Stage</span>
                  <select
                    value={app.stage}
                    onChange={(e) =>
                      updateApplicationStage(
                        app.id,
                        e.target.value as ApplicationStage,
                      )
                    }
                    className="flex h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {STAGES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    Tailored Resume Used
                  </span>
                  <select
                    value={app.resumeId}
                    onChange={(e) =>
                      updateApplicationResume(app.id, e.target.value)
                    }
                    className="flex h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground transition-colors duration-150 hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {state.resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs font-medium">
                <span className="text-muted-foreground">
                  Interview & Follow-up Notes
                </span>
                <Textarea
                  rows={3}
                  placeholder="Recruiter contacts, technical topics, follow-up dates..."
                  value={app.notes}
                  onChange={(e) =>
                    updateApplicationNotes(app.id, e.target.value)
                  }
                />
              </label>
            </Card>
          );
        })}
      </div>

      {visibleApps.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-semibold">
            No applications in this stage yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Track any opening from Job Finder to populate your pipeline.
          </p>
          {stageFilter !== "all" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStageFilter("all")}
              className="mt-4"
            >
              Show all stages
            </Button>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
