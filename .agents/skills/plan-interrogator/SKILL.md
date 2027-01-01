---
name: plan-interrogator
description: Stress-tests a project plan, feature spec, or repo idea before any code is written. Use to catch blind spots early, cut unnecessary scope, and verify constraints before creating a Draft.
---

# Plan Interrogator

Before writing code for any non-trivial feature:

1. Identify the smallest useful version that solves the user's actual problem.
2. Check privacy & Two-Lane impact: Does this expose any name, email, friend reference, or card total? Does it gate free fan content?
3. Check theme & mobile impact: Does it pass WCAG AA in both obsidian and zine, and work cleanly at 390px width?
4. Surface 1–3 concrete edge cases or blockers (route collisions like /:setCode, duplicate headers, double-downloads, missing alt text).
5. Propose a clear go/no-go checklist before editing files.
