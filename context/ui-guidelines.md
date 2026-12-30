# Career Finder — UI Guidelines

## Design Tokens
- Semantic CSS variables (`--background`, `--foreground`, `--card`, `--muted`, `--border`, `--primary`, `--accent`) live in `src/app/globals.css`.
- Dark mode uses `@custom-variant dark (&:where(.dark, .dark *));` controlled by `ThemeProvider` (`src/components/providers/theme-provider.tsx`).

## Layout & Navigation
- `WorkspaceShell` (`src/components/layout/workspace-shell.tsx`) implements a **Collapsible Sidebar Dashboard** on desktop and a compact horizontal navigation bar on mobile.
- The Resume Builder (`src/app/resumes/page.tsx`) uses a **Split Editor + Live Preview** layout with `@media print` rules (`.no-print` and `.print-resume`) for clean PDF export.

## Headless UI Primitives
- Dialogs (`src/components/ui/dialog.tsx`) and Tabs (`src/components/ui/tabs.tsx`) use `@base-ui/react` with the `render` prop for custom trigger/close elements.
- Password fields MUST use `PasswordInput` (`src/components/ui/password-input.tsx`) so every password input includes an accessible show/hide visibility toggle.
