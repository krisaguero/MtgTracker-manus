# AGENTS.md — DeckTune (krisaguero/MtgTracker-manus)

Loaded automatically by Freebuff at chat start (takes precedence over CLAUDE.md).

## Core Rules

- Draft-first workflow: Always open changes as Draft #XX. Never merge to main or modify production Supabase without explicit maintainer approval. Refer to merged Drafts as Maindecked.
- Thread naming: Pair session numbers with high-context titles (e.g., Thread 8: Mondo Upgrade with Loads of Graphic Fixes).
- Verification before pushing: Run `git diff --check && pnpm check && pnpm test && pnpm build` and report real pass/fail counts.
- Keep branches intact: Do not delete merged branches unless explicitly requested.

## Public Privacy Rules (Non-Negotiable)

- NEVER expose owner name, friend names, personal emails, or exact owned-card inventory totals on any public page, HTML, SEO metadata, JSON, blog post, /roadmap, /brews, /contribute, or /trade-pod.
- Keep private inventory totals strictly behind authenticated private My Stuff.
- Public submissions on /contribute land as pending_review with honeypot + consent checkbox; never leak private contact emails in public payloads.

## Two-Lane Fan Content Policy

- Lane A (Free Fan Content): 100% free and ungated — no paywalls, email capture gates, or checkout walls. Include visible Scryfall artist credits and the WotC Fan Content Policy notice.
- Lane B (Referrals / Sponsors): Isolate third-party links/codes inside `client/src/data/referrals.json` and render with `<ReferralChip id="..." />` (rel="sponsored noopener", visible "Referral link" label, no competing TCGs, never imply WotC endorsement).

## Unified Theme Tokens (WCAG AA/AAA Verified)

- Obsidian (Dark / Doom & Heavy-Metal Gig Poster): bg #0B0B0D, surface #141418, ink #F1EBDD, muted #BDB4A3, crimson text #F06A60 (never #C9342B), CTA #A8241C, teal #38C9BC, gold stamp #EAB537, hard offset shadow 4px 4px 0 #D9352B. Toggle tooltip: "Crank to 11". Easter egg: owl eyes.
- Zine (Light / Airy Indie Record-Shop Risograph): bg #F2ECE0, surface #FAF6EC, ink #111111, muted #3D3933, cobalt #0E4F8C, deep teal text #0E6B60 (never #2EA6A6), coral CTA #B5331E, gold stamp #F4C542, hard offset shadow 4px 4px 0 #111111. Toggle tooltip: "Matinee Mix". Easter egg: sunglasses sun-star.
- Dark-class guard: Always remove html.dark whenever data-theme="zine" is active.

## Image & Aspect-Ratio Standards

- /blog cards & article heroes: aspect-[4/3] w-full (no fixed pixel heights).
- Magic character thumbnails (e.g., Alesha): Scryfall art_crop with object-cover object-[50%_20%].
- Full Magic card scans inside articles & drawers: aspect-[63/88] object-contain.
- Page hero banners (16:9): zero baked-in text; keep artwork on the right and real HTML `<h1>` + subtitle on the open left half for SEO & WCAG contrast.

## Skills

- `.agents/skills/supabase-rls-and-migration-guard/SKILL.md` — Supabase RLS, migrations, pgTAP.
- `.agents/skills/public-privacy-and-pii-gate/SKILL.md` — public privacy/PII gate.
- `.agents/skills/draft-salvage-and-conflict-resolver/SKILL.md` — salvage stale/conflicting Drafts and PRs.
- `.agents/skills/trade-ledger-and-escrow-logic/SKILL.md` — trade ledger and escrow logic.
- `.agents/skills/wcag-theme-and-responsive-qa/SKILL.md` — WCAG theme and responsive QA.
- `.agents/skills/session-handoff/SKILL.md` — session handoff summaries.
