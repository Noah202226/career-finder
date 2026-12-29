---
name: verify-workspace
description: Run the Career Finder verification gate (strict TypeScript typecheck, ESLint with zero warnings, and full Next.js production build).
---

# Verify Career Finder Workspace

Run all three verification checks from the repository root (`career-finder/`):

1. **Typecheck**:
   ```bash
   npm run typecheck
   ```
2. **Lint** (must report 0 errors and 0 warnings):
   ```bash
   npm run lint
   ```
3. **Production Build**:
   ```bash
   npm run build
   ```

If any step fails, fix all reported issues and re-run the full gate before committing.
