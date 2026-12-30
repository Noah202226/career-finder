# CLAUDE.md

Follow all project rules and progressive-disclosure pointers in [`AGENTS.md`](./AGENTS.md).

## Quick Context Routing
- Data model & store: `context/architecture.md`
- UI tokens & Base UI components: `context/ui-guidelines.md`
- Verification & release workflow: `context/workflows.md`

## Shared Skills (Single Source of Truth)
**Do not create `.claude/skills/` or duplicate skill files.** All agent skills live exclusively in `.agents/skills/` (indexed by `.agents/skills.json`):
- Convex backend & auth skills: `.agents/skills/convex/SKILL.md` and `.agents/skills/convex/companions/`
- UI/UX design intelligence: `.agents/skills/ui-ux-pro-max/SKILL.md` and `.agents/skills/ui-ux-pro-max/companions/`
- Workspace verification: `.agents/skills/verify-workspace/SKILL.md`
- Guided Git commit & push: `.agents/skills/git-push-workflow/SKILL.md`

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
