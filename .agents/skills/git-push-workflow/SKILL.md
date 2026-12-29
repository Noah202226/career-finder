---
name: git-push-workflow
description: >-
  Guided Git commit and push workflow. Use when the user asks to commit,
  push to GitHub, release changes to origin/main, or save work to git.
  Inspects all changes, checks secrets, prompts a commit message modal for
  explicit user approval, runs the pre-push build gate, and only then stages,
  commits, and pushes.
---

# Guided Git Commit & Push Workflow

Follow this sequence whenever the user asks to commit or push changes to GitHub. Never stage, commit, or push without explicit user approval of the commit message.

## 1. Inspect Changes & Check Secrets Hygiene

Run a read-only inspection first:

```bash
git status -uall --short --branch
git diff --stat
git remote -v
```

- Review tracked diffs (`git diff` when needed) and list all untracked files so suggested commit messages accurately reflect every change.
- If the working tree is clean and there are no unpushed commits, report that nothing needs to be committed or pushed and stop.
- **Secrets check:** Verify no sensitive files (`.env.local`, `.pem`, admin keys, deployment tokens, or database backup ZIPs) are untracked or staged. Stop immediately if any sensitive file appears.

## 2. Prompt with Interactive Modal & Wait for Confirmation

Summarize the target (`<branch> -> origin/<branch>`), secrets check, and grouped file list, then present an interactive choice modal (`ask_question`) with:

1. **Commit message selection:** 2–3 concise Conventional Commit options (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, <= 72 chars) with the recommended option first, plus a custom input option.
2. **Action confirmation:**
   - `(Recommended) Run pre-push build, commit, and push to origin/<branch>`
   - `Commit and push without build (docs/skills-only or offline)`
   - `Cancel (do not commit or push)`

**STOP here.** Do not run build, `git add`, `git commit`, or `git push` until the user responds.

## 3. Run Pre-Push Build Gate, Stage, Commit & Push

- If the user chose **Cancel**, stop cleanly without touching Git.
- If the user chose **Run pre-push build, commit, and push**, run the project's production build command (e.g. `npm run build`, without redundantly re-running `typecheck` and `lint` if already verified during development).
  - If the build fails due to code/type errors, stop immediately and report the error.
- Once the build passes (or the user explicitly chose docs-only/offline skip), execute:

```bash
git add -A
git commit -m "<approved commit message>"
git push origin <current-branch>
```

## 4. Report Result & Safety Guardrails

- Report the new commit SHA, branch, and remote push confirmation.
- **Non-fast-forward rejection (remote ahead):** Stop and ask before pulling or rebasing.
- **Never** force-push to `main`, amend already-pushed commits unprompted, or disable TLS verification (`http.sslVerify false`).
