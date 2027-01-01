---
name: github-actions-pipeline
description: Audit, harden, and optimize GitHub Actions workflows (.github/workflows/*.yml), concurrency locks, permissions, and Discord webhook notifications.
---

# GitHub Actions Pipeline

- Use least-privilege permissions (contents: read unless explicitly writing).
- Add concurrency guards where appropriate to prevent overlapping runs.
- Keep workflow_dispatch enabled on webhook/notification workflows (such as notify-blog-discord.yml) for safe on-demand tests.
- Never print raw secret values or webhook URLs in logs.
- Guard Discord blog announcements so only newly added/published articles fire (no spam on typo/CSS edits).
