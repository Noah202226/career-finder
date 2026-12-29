# Career Finder — Architecture & Data Model

## Core Entities
Defined in `src/lib/types.ts` and mirrored in `convex/schema.ts`:
1. **`resumes`** — Tailored resumes with contact metadata, summary, skills array, experience entries, education entries, and template (`modern` | `executive` | `minimal`).
2. **`jobs`** — Curated or user-added job listings with company, workMode (`remote` | `hybrid` | `onsite`), salaryRange, experienceLevel, skills, and saved bookmark state.
3. **`applications`** — Pipeline tracking records linking a `jobId` + `resumeId` with stage (`saved` | `applied` | `interview` | `offer` | `rejected`) and prep notes.

## Matching Engine (`src/lib/matching.ts`)
- `computeJobMatch(job, resume)` calculates a live 0–100% skill overlap score against the currently selected active resume and returns `matchedSkills` and `missingSkills`.
- Clicking a missing skill chip in Overview or Job Finder immediately adds it to the active resume and updates match scores everywhere.

## Realtime Sync & Local Browser Mode
- `src/components/providers/career-store-provider.tsx` checks `process.env.NEXT_PUBLIC_CONVEX_URL`.
- When configured, it mounts `ConvexProvider` and reports `backendMode = "convex"`.
- When unset, it runs in **Local Browser Mode** (`localStorage` key `career-finder-workspace-v1` + cross-tab `storage` sync) seeded with `src/lib/seed-data.ts`.
