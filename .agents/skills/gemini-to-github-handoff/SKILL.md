---
name: gemini-to-github-handoff
description: Packages Gemini-authored code, workflow, config, or content updates into a thin, zero-ambiguity Draft handoff bundle for Freebuff or Cue.
---

# Gemini-to-GitHub Handoff

Every handoff packet should include:

1. Target repo + branch/Draft number (never target main directly).
2. Exact file paths, Drive URLs, and copy/tokens to apply (zero vague phrasing).
3. Constraints checklist: Draft-only, privacy scrub, Two-Lane rules, WCAG AA tokens, exact image ratios.
4. Verification command: `git diff --check && pnpm check && pnpm test && pnpm build`.
5. Keep downstream reasoning minimal so the agent applies changes cleanly on the first pass.
