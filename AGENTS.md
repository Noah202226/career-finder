# Career Finder — AI Agent Guardrails (ArcRails Vault Stack)

## Stack & Architecture
- **Framework**: Next.js App Router (Server Components by default; add `"use client"` only at interactive leaves/providers).
- **Language**: Strict TypeScript (`strict: true`, zero implicit `any`).
- **Styling**: Tailwind CSS v4 with semantic CSS variables in `src/app/globals.css` supporting dark and light themes.
- **UI Primitives**: Headless `@base-ui/react` wrapped in `src/components/ui/` (use `render` prop for custom triggers/close buttons).
- **Backend & Persistence**: Convex Cloud (`convex/schema.ts`) with automatic **Local Browser Mode** fallback (`localStorage`) when `NEXT_PUBLIC_CONVEX_URL` is unset.
- **Next.js Dev Indicators**: Keep `devIndicators: false` in `next.config.ts`.

## Progressive Disclosure (`context/`)
Read only the relevant doc before editing:
- `context/architecture.md` — Data entities (`resumes`, `jobs`, `applications`), matching engine, and Local vs. Convex mode.
- `context/ui-guidelines.md` — Theme tokens, Base UI patterns, responsive shell, and print/PDF styling.
- `context/workflows.md` — Verification gate commands and release checklist.

## Non-Negotiable Rules
1. Never commit `.env.local`, API keys, or Convex admin tokens.
2. Always preserve **Local Browser Mode** fallback so the app runs cleanly without `NEXT_PUBLIC_CONVEX_URL`.
3. Never create `.claude/skills/` or duplicate skill copies — `.agents/skills/` (with companion directories registered in `.agents/skills.json`) is the single source of truth for all agents, including Claude Code.
4. Run `npm run typecheck`, `npm run lint` (0 errors, 0 warnings), and `npm run build` before finishing a feature or pushing.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
