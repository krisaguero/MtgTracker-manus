---
name: Cue ↔ Gemini Handoff
about: Track a phased MtgTracker code update, patch, or verification task between Kris, Cue, and Gemini
title: "[Handoff] "
labels: ["handoff"]
assignees: []
---

## Goal
Describe the outcome in 1–2 sentences.

## Base Commit / Branch
- Base: `main` @ `<sha>`
- Branch / Patch: `<branch-name or patch-file>`

## Scope (Keep PR-Sized)
- [ ] File or component 1
- [ ] File or component 2

## Pre-Push Checklist
- [ ] Respects `podPrivacy.ts` (no private cost basis / sealed box leakage)
- [ ] TCGplayer links routed via `client/src/lib/affiliateLinks.ts`
- [ ] `pnpm test` passes
- [ ] `pnpm build` passes

## Follow-Up / Log
After merging, add one row to the **Sync Update Log** in `docs/CUE_HANDOFF.md`.
