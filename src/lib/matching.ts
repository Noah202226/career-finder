import type { JobRecord, ResumeRecord } from "./types";

export interface MatchBreakdown {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
}

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

export function computeJobMatch(
  job: JobRecord,
  resume: ResumeRecord | undefined,
): MatchBreakdown {
  if (!resume || job.skills.length === 0) {
    return {
      score: 0,
      matchedSkills: [],
      missingSkills: job.skills,
    };
  }

  const resumeCorpus = [
    ...resume.skills,
    resume.targetRole,
    resume.headline,
    resume.summary,
    ...resume.experience.flatMap((exp) => [exp.role, ...exp.highlights]),
  ]
    .join(" ")
    .toLowerCase();

  const normalizedResumeSkills = new Set(resume.skills.map(normalizeSkill));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of job.skills) {
    const normalized = normalizeSkill(skill);
    if (
      normalizedResumeSkills.has(normalized) ||
      resumeCorpus.includes(normalized)
    ) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const score = Math.round((matchedSkills.length / job.skills.length) * 100);
  return { score, matchedSkills, missingSkills };
}
