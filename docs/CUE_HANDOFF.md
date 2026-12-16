# MtgTracker — Cue & Gemini GitHub Handoff Hub

This file replaces the external Google Doc as the version-controlled source of truth for handoffs between **Kris**, **Cue**, and **Gemini**.

- **Repository:** `krisaguero/MtgTracker-manus` (`main`)
- **Last Audited Base:** `5ecc806` (`feat(shelf): integrate collection tools and RPG profiles`; preserved current main before Phase 1 work)
- **Live Site:** https://mtg-tracker-manus-current.vercel.app/
- **Legacy Google Doc Archive:** [Working Handoff Doc](https://docs.google.com/document/d/1HD5zXSDByVvdNYMWs1amdJFt9RfnRE62e-ccvA0bAcg/edit) (read-only archive once this file is merged)

## How Handoffs Work (GitHub-First)

1. Open a branch or PR per phase (never one mega-commit).
2. Use `.github/ISSUE_TEMPLATE/cue-handoff.md` for new tasks or patch requests.
3. Run the **Pre-Push Review Checklist** below before merging to `main`.
4. Log each merged handoff in the **Sync Update Log** at the bottom of this file.

## Pre-Push Review Checklist

- [ ] No private purchase prices, sealed-box counts, or shelf rows exposed outside `podPrivacy.ts`.
- [ ] Sealed C17 Dragons and Vampires precons remain locked out of trade matching and bulk pulls.
- [ ] All TCGplayer links route through `client/src/lib/affiliateLinks.ts` (`utm_source=mtgtracker`, `utm_medium=web`, `utm_campaign=<route>`).
- [ ] Non-TCGplayer retailers remain secondary/collapsed (`<details>More retailers</details>`) to keep affiliate UX clean.
- [ ] Never claim `isTracked: true` unless `VITE_TCGPLAYER_AFFILIATE_BASE` is configured with a valid Impact URL template (`u={url}`).
- [ ] Primary tools stay above the fold; verbose disclosures/methodology sit in `<details>`.
- [ ] Run `pnpm test` and `pnpm build` green before merging to `main`.

## Active Phase Queue

### Phase 1 — TCGplayer Fixes & Pod Trade-Balancing Foundation (Implemented; focused tests pass; full-suite failures documented)
Supplied trade-balance and TCGplayer changes reviewed and implemented on `5ecc806`; the final scope includes app integrations, regression tests, and this GitHub-first handoff hub.

- [x] `client/src/lib/affiliateLinks.ts` — Add `buildTcgplayerProductUrl` for exact-printing `/product/{tcgplayer_id}` links with search fallback.
- [x] `client/src/lib/preconMarketplaceLinks.ts` — Route legacy `tcgplayerCardSearchUrl` through `affiliateLinks.ts` and order TCGplayer first ahead of Amazon, Card Kingdom, and eBay.
- [x] `client/src/lib/podTradeBalance.ts` — Account-scoped fairness mode (`on` / `soft` / `off`), condition multipliers (`NM`–`DMG`), running Pod Tab totals, 20% market drift spike checks, and wishlist-vs-duplicate matching with buy-remainder split.
- [x] `client/src/components/PodTradeBalancePanel.tsx` + `client/src/pages/PodTradingHub.tsx` — Mount Strict/Soft/Off fairness toggle (private account-keyed `localStorage`), peer totals, and **Buy remainder on TCGplayer** link; bilateral approvals and both handoff confirmations remain required.
- [x] Tests: focused affiliate-link, precon-link, trade-balance, and ledger tests pass (33 tests across 4 files).

### Validation Notes (2026-12-16)
- `pnpm check` passed and `pnpm build` succeeded with existing large-chunk/dynamic-import warnings.
- Full suite: 64 failed / 16 files, 699 passed / 138 files. The pre-patch base also had 64 failures / 16 files (690 passed / 137 files); all 33 focused tests for the changed behaviors pass. Failures include stale roadmap copy, imported market snapshots dated November while tests expect October, and Deck Gallery expectations for custom `Borg Cube` image data. Preserve the import data until its source is reviewed; do not merge until the full-suite gate is addressed.
- Living Ledger Section 5 remains at `2026-12-16T08:41:00-07:00`, matching the source document; no refresh was needed.
- Production has no valid `VITE_TCGPLAYER_AFFILIATE_BASE` Impact template configured. TCGplayer links remain direct and untracked; sponsored metadata is only applied when the link builder confirms tracking.

### Phase 2 — Monetization & Remaining Wiring
- [ ] Wire `affiliateLinks.ts` into `DailyMovers.tsx`, `DeckGalleryDetail.tsx`, and `ArenaDuelPage.tsx` (`CardDetail.tsx` already uses `MarketBuyActions`).
- [ ] Configure `VITE_TCGPLAYER_AFFILIATE_BASE` in Vercel once Impact approves the tracking template.
- [ ] Verify `/affiliate-disclosure` and `/privacy` stay accurate after tracking goes live.

### Phase 3 — Pod Visuals & Mutual Trade Tickets
- [ ] Shared duplicate binder grid (Scryfall art) + WUBRG color-pie heatmap per pod member.
- [ ] Sealed-box lock badge so sealed precons (C17 Dragons & Vampires) never appear as tradable.
- [ ] 2-way mutual match finder and 3-way triangle trade solver across Kris, Clancey, and Robert.
- [ ] 72-hour card holds, `TRADE` / `LOAN` / `GIFT` / `IOU` entry kinds, and trade-time price snapshot Supabase migration.
- [ ] Post-trade market drift card (`Since We Traded`) and 7-day `>=20%` spike warnings before confirming.

### Phase 4 — Account, Precon & Third-Party Sync
- [ ] Owned-vs-missing deck diff (`In Shelf` / `In Another Deck` / `Held by Pod` / `Need to Buy`).
- [ ] ManaBox incremental delta import (`added`, `removed`, `quantity changed`).
- [ ] Archidekt and Moxfield public deck import/export + Deckbox.org CSV tradelist bridge.
- [ ] Scryfall `tcgplayer_id` enrichment for exact-printing affiliate links.
- [ ] Per-collection privacy tiers (`Private`, `Pod Only`, `Unlisted Link`, `Public`) and rolling Supabase JSON/CSV backup snapshots.

## Active MTG Google Automations

| Automation | Cadence | Target Output | Repo / Doc Sync |
| --- | --- | --- | --- |
| Mtg market | Daily by 6:45 AM | Top 250 Market Movers + Notion review | Living Ledger (`1jX8TNwe4An4ar5neXdHiw78DOhioGBAxeNlB_OP34c0`) |
| Daily Precon Upgrade Radar | Daily, morning | EDHREC Hot-25 vs. 29 owned precons | `client/public/data/precon-radar-ledger.json` via `.github/scripts/update_precon_radar_ledger.py` |
| Daily Commander Upgrades Blog Post | Daily by 8:00 PM | Precon Swerve content for 29 owned precons | Living Ledger |

## Sync Update Log

| Date | Commit / PR | Owner | Summary |
| --- | --- | --- | --- |
| 2026-12-16 | `268966a` | Cue | Added email code + password auth for `/shelf`, safe pod sharing migrations (`20261216000000` & `20261216000100`). |
| 2026-12-16 | `4680b5ac24c62fe973c99719254e854e6c53cc65` / [draft PR #9](https://github.com/krisaguero/MtgTracker-manus/pull/9) | Gemini → Cue | Implemented Phase 1 TCGplayer safeguards and Pod balance foundation; added the GitHub-first handoff hub and issue template. |
