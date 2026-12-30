"use client";

import * as React from "react";
import { Check, MapPin, Plus, Sparkles } from "lucide-react";
import type { MatchBreakdown } from "@/lib/matching";
import type { JobRecord } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface JobMatchCardProps {
  job: JobRecord;
  match: MatchBreakdown;
  sourceLabel?: string;
  showWorkMode?: boolean;
  headerActions?: React.ReactNode;
  footerActions: React.ReactNode;
  onAddMissingSkill: (skill: string) => void;
}

export function JobMatchCard({
  job,
  match,
  sourceLabel,
  showWorkMode = false,
  headerActions,
  footerActions,
  onAddMissingSkill,
}: JobMatchCardProps) {
  const totalSkills = match.matchedSkills.length + match.missingSkills.length;
  const barColor =
    match.score >= 75
      ? "bg-emerald-500"
      : match.score >= 50
        ? "bg-primary"
        : "bg-amber-500";

  return (
    <Card interactive className="flex flex-col justify-between p-5">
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
                <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                {match.score}% match
              </Badge>
              {sourceLabel ? (
                <Badge variant="outline">{sourceLabel}</Badge>
              ) : null}
            </div>

            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{job.company}</span>
              <span aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                {job.location}
              </span>
              {showWorkMode ? (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="capitalize">{job.workMode}</span>
                </>
              ) : null}
              <span aria-hidden="true">•</span>
              <span>{job.salaryRange}</span>
            </p>
          </div>

          {headerActions ? (
            <div className="flex shrink-0 items-center gap-1">
              {headerActions}
            </div>
          ) : null}
        </div>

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
              onClick={() => onAddMissingSkill(skill)}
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
        <div className="flex items-center gap-2">{footerActions}</div>
      </div>
    </Card>
  );
}
