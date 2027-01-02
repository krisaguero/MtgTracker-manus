---
name: draft-salvage-and-conflict-resolver
description: Audit older or conflicting Draft/PR branches against latest main, produce an already-live vs. missing vs. risky checklist, resolve merge conflicts cleanly without reverting newer work, and keep old Drafts open until replacements are merged. Use whenever salvaging, rebasing, reconciling, or cleaning up stale or stacked Drafts and PRs.
---
# Draft Salvage and Conflict Resolver

Recover unmerged value from stale or conflicting Drafts without losing progress or regressing newer commits on `main`.

## When to Use

- Auditing open, stale, or conflicting Drafts/PRs against `main`
- Splitting a large backlog of stacked PRs into safe incremental waves
- Resolving merge conflicts on a salvage branch before marking Ready

## Steps

1. Fetch latest `origin/main` and record its exact commit SHA before inspecting any Draft.
2. Compare the target Draft's changed files against `origin/main` and write a concise three-part checklist:
   - Already implemented or superseded on `main`
   - Genuinely missing and safe to port now
   - High-risk or large refactors to hold for a dedicated follow-up
3. Work in a fresh branch off `origin/main` (one wave or closely related stack per Draft). Preserve newer design tokens, privacy fixes, CI workflows, and tests already on `main`.
4. Check every conflicting file against `origin/main`, not just the first file surfaced locally. Verify zero conflicts remain after pushing.
5. Run typecheck, tests, and production build (`pnpm check`, `pnpm test`, `pnpm build`, `git diff --check`) and report exact pass/fail counts.
6. Keep original Drafts and all branches intact until the replacement Draft is merged into `main` and CI is green. When closing a superseded Draft, link its replacement merge commit in a comment.

## Gotchas

- Never force-close or delete branches before verifying every unique file/feature was either ported or intentionally deferred.
- Watch for stale test assertions (for example, hard-coded year strings) and SSR incompatibilities (`Link` vs. plain `<a>`) introduced when combining old and new components.
- Verify live GitHub mergeability and CI status on the PR page before merging.
