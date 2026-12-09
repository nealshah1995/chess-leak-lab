---
name: Git ignore and artifact discovery
description: Replit's artifact scanner respects git-ignored paths, so excluding artifacts/ unregisters artifacts and workflows.
---

Never add `artifacts/` to `.gitignore` or `.git/info/exclude`.

**Why:** Replit's artifact discovery respects git ignore rules; excluding `artifacts/` immediately hides `artifacts/chess-leak-lab/.replit-artifact/artifact.toml` and removes the artifact and its preview workflow.

**How to apply:** Keep `artifacts/` unignored even when the local `main` branch tracks the clean GitHub `origin/main` history. Untracked files under `artifacts/` do not block `git pull` as long as `origin/main` never tracks `artifacts/`.
