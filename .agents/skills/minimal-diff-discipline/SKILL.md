---
name: minimal-diff-discipline
description: Keeps code edits, refactors, and Draft changes small, explicit, and surgical. Use whenever writing or modifying code, reviewing diffs, or preparing Draft packets to prevent scope bloat and drive-by edits.
---

# Minimal Diff Discipline

1. One concern per Draft. If the description needs "also", split it into a follow-up Draft.
2. State assumptions before editing. Surface trade-offs instead of silently picking an unstated behavior.
3. Touch only what the task requires. No unrequested refactors, style churn, or drive-by rewrites of unrelated files.
4. No speculative abstractions. Prefer a clear 10-line helper over a premature generic framework.
5. Verify exact impact. Run targeted tests plus `git diff --check && pnpm check && pnpm test && pnpm build` before reporting done.
