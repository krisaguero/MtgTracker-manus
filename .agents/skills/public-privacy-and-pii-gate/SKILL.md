---
name: public-privacy-and-pii-gate
description: Scan diffs, public JSON data, blog posts, OG tags, and Discord or webhook payloads to block private personal details, emails, exact inventory counts, tokens, and mass mentions before shipping. Use before opening or merging any public-facing Draft/PR, publishing articles, or modifying webhook notification scripts.
---
# Public Privacy and PII Gate

Prevent accidental leaks of personal details, private collection counts, credentials, or abusive mentions into public pages, repositories, or chat webhooks.

## When to Use

- Before opening, reviewing, or merging a Draft/PR affecting public pages, JSON feeds, or metadata
- Before publishing blog posts, changelogs, or Discord/webhook announcements
- When editing notification scripts, referral configs, or public form handlers

## Steps

1. Inspect the diff and generated JSON/payloads for:
  - Real owner names, friend/playgroup names, personal handles, email addresses, phone numbers, or physical addresses
  - Private inventory totals, exact card counts, purchase prices, or profit margins
  - API keys, webhook URLs, tokens, or unredacted environment variables
  - Discord mass-mention tokens (`@everyone`, `@here`, raw role/user pings)
2. Scrub or neutralize webhook payloads before dispatch (strip emails, handles, mass mentions, and inventory figures; reject unexpected keys).
3. Verify external links and metadata:
  - Referral or affiliate links carry a visible disclosure label and `rel="sponsored noopener"`.
  - Public forms include basic abuse protection (honeypot field, input validation, and rate limiting or review queue).
4. Run a dry-run check when modifying notification workflows and confirm zero private strings appear in sample output.
5. Report clearly whether the check passed cleanly or list the exact file and line that needs redaction before merging.

## Gotchas

- Do not include raw webhook URLs or secrets in test fixtures or commit messages; read them from encrypted CI secrets or environment variables.
- Check both rendered HTML/OG metadata and raw JSON files under `client/public/` or `client/src/data/`.
- Never fabricate missing public data to replace a scrubbed field; omit the field or use a neutral placeholder label.
