# Career Finder — Development & Verification Workflows

## Local Development
```bash
npm run dev
```
Runs cleanly in **Local Browser Mode** with zero env vars required.

## Connecting Convex Cloud (Optional)
1. Copy `.env.example` to `.env.local`.
2. Run `npx convex dev` to provision your Convex deployment and populate `NEXT_PUBLIC_CONVEX_URL`.

## Verification Gate (Required Before Committing)
```bash
npm run typecheck
npm run lint
npm run build
```
All three must pass with **0 errors and 0 warnings**.

## Skills & Repo Hygiene
- **Never create `.claude/skills/`**: All skills live exclusively in `.agents/skills/` (referenced by both Antigravity and `CLAUDE.md`).
- **Keep `.agents/skills/` tidy**: Group companion sub-skills inside `.agents/skills/<skill>/companions/` and register them in `.agents/skills.json`.
- **Avoid duplicated UI**: Extract shared patterns (e.g. `PasswordInput`, `JobMatchCard`, `GoogleOAuthSection`) into `src/components/`.
