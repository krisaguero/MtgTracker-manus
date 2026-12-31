# MtgTracker — Cue & Gemini GitHub Handoff Hub

This file replaces the external Google Doc as the version-controlled source of truth for handoffs between **Kris**, **Cue**, and **Gemini**.

- **Repository:** `krisaguero/MtgTracker-manus` (`main`)
- **Last Audited Base:** `73e183d9ebc761cdce47439dc75f79d0d3b27296` (`main`; PR #43 merged and production verified 2026-12-30)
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
- [ ] Run `pnpm test`, `pnpm check`, and `pnpm build` green before merging to `main`.

## Active Phase Queue

### Phase 1 — TCGplayer Fixes & Pod Trade-Balancing Foundation (Implemented; focused tests pass; full-suite failures documented)
Supplied trade-balance and TCGplayer changes reviewed and implemented on `5ecc806`; the final scope includes app integrations, regression tests, and this GitHub-first handoff hub.

- [x] `client/src/lib/affiliateLinks.ts` — Add `buildTcgplayerProductUrl` for exact-printing `/product/{tcgplayer_id}` links with search fallback.
- [x] `client/src/lib/preconMarketplaceLinks.ts` — Route legacy `tcgplayerCardSearchUrl` through `affiliateLinks.ts` and order TCGplayer first ahead of Amazon, Card Kingdom, and eBay.
- [x] `client/src/lib/podTradeBalance.ts` — Account-scoped fairness mode (`on` / `soft` / `off`), condition multipliers (`NM`–`DMG`), running Pod Tab totals, 20% market drift spike checks, and wishlist-vs-duplicate matching with buy-remainder split.
- [x] `client/src/components/PodTradeBalancePanel.tsx` + `client/src/pages/PodTradingHub.tsx` — Mount Strict/Soft/Off fairness toggle (private account-keyed `localStorage`), peer totals, and **Buy remainder on TCGplayer** link; bilateral approvals and both handoff confirmations remain required.
- [x] Tests: focused affiliate-link, precon-link, trade-balance, and ledger tests pass (33 tests across 4 files).

### Validation Notes (2026-12-16)
- Latest main validation: `pnpm check` passed with pinned pnpm 10.4.1, `pnpm build` succeeded with existing chunk/dynamic-import warnings, 26 focused affiliate/disclosure tests and 8 importer tests passed, and workflow YAML assertions passed.
- Full suite: 64 failed / 16 files, 699 passed / 138 files. The pre-patch base also had 64 failures / 16 files (690 passed / 137 files). Failures include stale roadmap copy, imported market snapshots dated November while tests expect October, and Deck Gallery expectations for custom `Borg Cube` image data. Preserve imported data until its source is reviewed; the broader suite was not rerun for the owner-directed main push.
- Living Ledger Section 5 remains at `2026-12-16T08:41:00-07:00`, matching the source document in the Dec 17 comparison. A fresh Drive search for the approved article release found no accessible copy of the linked source doc, so the source could not be rechecked and no ledger edit was made.
- Production has no valid `VITE_TCGPLAYER_AFFILIATE_BASE` Impact template configured. TCGplayer links remain direct and untracked; sponsored metadata is only applied when the link builder confirms tracking.

### Approved Articles & Private Alesha Connector (published; production deployment ready)
- Scope is limited to the five owner-approved article drafts, the two existing live-date label corrections, and the private Alesha connector with its five reviewed variants. Article bodies and approved route targets match the publication review exactly.
- Migration `20261218000000_private_alesha_variants` is applied. All five complete reviewed payloads are stored in the separate table; payload hashes match the approved local bundle, and the original Deckbox source row remains unchanged. Forced owner/email-scoped RLS is enabled; authenticated users have SELECT only, with no anon SELECT or authenticated INSERT. Private card-by-card data stays outside public assets and GitHub.
- The checked-in Section 5 JSON remains at `2026-12-16T08:41:00-07:00`; the last successful source comparison on Dec 17 found it current. The linked Google Doc is not currently discoverable through the connected Drive search, and no Section 5 data was changed in this release.
- Focused connector tests pass (21 tests across 2 files), and the five private bundle records pass the hardened validator. Final gates pass with pinned pnpm 10.4.1: `pnpm test` (788 tests across 157 files), `pnpm check`, and `pnpm build` (with the existing large-chunk advisory). PR #14 is merged; the canonical Vercel production deployment for `7d0c550` is READY.

### Phase 2 — Monetization & Remaining Wiring
- [x] Wire `affiliateLinks.ts` into `DailyMovers.tsx`, `DeckGalleryDetail.tsx`, and `ArenaDuelPage.tsx` (`CardDetail.tsx` already uses `MarketBuyActions`).
- [ ] Configure `VITE_TCGPLAYER_AFFILIATE_BASE` in Vercel once Impact approves the tracking template.
- [ ] Verify `/affiliate-disclosure` and `/privacy` stay accurate after tracking goes live.

### Phase 3 — Pod Visuals & Mutual Trade Tickets
- [ ] Shared duplicate binder grid (Scryfall art) + WUBRG color-pie heatmap per pod member.
- [ ] Sealed-box lock badge so sealed precons (C17 Dragons & Vampires) never appear as tradable.
- [ ] 2-way mutual match finder and 3-way triangle trade solver across Kris, Clancey, and Robert.
- [ ] 72-hour card holds, `TRADE` / `LOAN` / `GIFT` / `IOU` entry kinds, and trade-time price snapshot Supabase migration.
- [ ] Post-trade market drift card (`Since We Traded`) and 7-day `>=20%` spike warnings before confirming.

### Phase 3.5 — Multi-Player Envelope Bundling & Bulk-Trade Worthiness (Queued)
Goal: Make mailing cards across friends (PWE / bubble mailer) worth the postage while preventing duplicate bulk swaps. Extends `client/src/lib/podTradeBalance.ts` and `client/src/pages/PodTradingHub.tsx` (zero new Supabase migration required for the initial MVP).

- [ ] **Shipping-Threshold Staging Queue:** Configurable per-pod minimum before marking a swap `Ready to Mail` (default `$10–$15` PWE, `$35–$50` tracked bubble mailer). Smaller swaps stay staged with a progress bar (`$X.XX / $15.00 threshold`).
- [ ] **“Pad This Envelope” & Owned-Copy Filter:** Suggest 4–8 cheap (`$0.25–$2.00`) extras matching the recipient’s wishlist or deck gaps, privately filtered via `podPrivacy.ts` so cards the recipient already owns are excluded.
- [ ] **Envelope Slot Counter & Batch Mail Day:** Track approximate PWE slot capacity (~6–8 sleeved cards before parcel rate) and group pending trades into a single “Mail Day” pull checklist per recipient.
- [ ] **Bulk Theme Packs & 3-Way Chain Routing:** Support flat-priced mini-bundles (e.g., 10–15 commons/uncommons as one trade line) and surface 3-way triangle/pass-along routes to cut total envelopes across 3+ pod members.
- [ ] **Postage Credit & Cost-vs.-TCGplayer Sanity Check:** Optional flat shipping credit (`$1.00` PWE / `$5.00` tracked) inside `computePodPeerTabs`, plus a side-by-side hint comparing mail value vs. buying online via `buildTcgplayerMassEntryUrl`.
- [ ] **Lightweight Mail-Status Chip:** Per-envelope `Packed` → `Mailed` → `Received` status (with optional tracking number).

### Phase 4 — Account, Precon & Third-Party Sync
- [ ] Owned-vs-missing deck diff (`In Shelf` / `In Another Deck` / `Held by Pod` / `Need to Buy`).
- [ ] ManaBox incremental delta import (`added`, `removed`, `quantity changed`).
- [ ] Archidekt and Moxfield public deck import/export + Deckbox.org CSV tradelist bridge.
- [ ] Scryfall `tcgplayer_id` enrichment for exact-printing affiliate links.
- [ ] Per-collection privacy tiers (`Private`, `Pod Only`, `Unlisted Link`, `Public`) and rolling Supabase JSON/CSV backup snapshots.

### Classic Duel Deck Browser — published (PR #18 merged; production deployment ready)
- [x] Add the 18 supplied Scryfall-verified lists to `client/src/data/classicDuelDecks.ts` and expose them at `/classic-duel-boxes` as a read-only companion browser.
- [x] Keep the Classic Duel browser disconnected from collection scans, trade matching, and Battle Box pull queues. The existing C17 source describes only opened Feline Ferocity / Arcane Wizardry builds; Draconic Domination and Vampiric Bloodlust remain sealed and outside the lists.
- [x] Add tests for each deck's exact `formatSize` total and the four-copy non-basic limit.
- [x] Regression coverage verifies exact format totals, four-copy limits, unique shareable deck IDs, route, and navigation.
- [x] Pinned pnpm 10.4.1: `pnpm check` and `pnpm build` passed; the build emitted dynamic-import and large-chunk advisory warnings.
- [x] Full release gates passed on tested PR head `261bffcd9269af9262cdc7b05dc33a00e75348a4`: `pnpm test` (796 tests across 158 files), `pnpm check`, and `pnpm build`; build retains the existing large-chunk advisory. Incomplete drafts remain excluded, and sealed C17 Dragons/Vampires remain outside trade matching and bulk pulls.
- [x] PR #18 was merged by squash as `3124650c4508a80bc0ba90c21091c3428f15fe28`; remote PR checks passed.
- [x] The production deployment for the merge SHA is READY: [live Classic Duel browser](https://mtg-tracker-manus-current.vercel.app/classic-duel-boxes).
- [x] The linked Living Ledger source returned not found; Section 5 JSON remains at `2026-12-16T08:41:00-07:00` and was left unchanged.

Draft backlog from `CLASSIC_DUEL_DECK_DRAFTS` (not promoted or padded):
- `duel-decks-from-chaff` — incomplete WU Spirits/Auras and RB Aggro/Burn outlines; source lacks full lists, so complete from physical inventory before promotion.
- `perplexity-rg-dragon-ramp` — incomplete Red/Green Dragon Ramp draft with 40 nonlands, no lands, off-color cards, and overlap with Big Game Hunters; needs a reviewed rebuild before promotion.
- `so-far-jabari-deep-think` — superseded by `client/src/data/preconSwerveDecks.ts`; keep as historical draft only.
- `olympic-commander-house-rules` — multiplayer rules variant; model as a scenario/rules card, not a decklist.

## Active MTG Google Automations

| Automation | Cadence | Target Output | Repo / Doc Sync |
| --- | --- | --- | --- |
| Mtg market | Daily by 6:45 AM | Top 250 Market Movers + Notion review | Living Ledger (`1jX8TNwe4An4ar5neXdHiw78DOhioGBAxeNlB_OP34c0`) |
| Daily Precon Upgrade Radar | Daily, morning | EDHREC Hot-25 vs. 29 owned precons | `client/public/data/precon-radar-ledger.json` via `.github/scripts/update_precon_radar_ledger.py` |
| Daily Commander Upgrades Blog Post | Daily by 8:00 PM | Precon Swerve content for 29 owned precons | Living Ledger |
| Daily Gemini Battle Box Ideas | Daily at 9:15 AM Pacific | One themed weekly candidate pod, starting with a two-deck core and refined in place daily; an optional third/fourth deck may be added Thu–Sun only when it improves the pod | `.github/workflows/daily-gemini-ideas.yml` → one week-keyed entry at `/daily-gemini-ideas`, separate from the curated 71-deck Battle Box; reads only the public reference and uses Actions secret `GEMINI_API_KEY` |

The Gemini archive is schema v3. Its public project queue links proposals only to exact deck titles in the public Battle Box reference; owner review states (`Needs review`, `Keep`, `Refine`, `Archive`) are preserved across daily merges. The weekly companion and Sunday roundup are editorial drafts only, sourced from verified public Scryfall flavor text when making lore claims; neither is auto-published as a blog post. Their support angle is explicitly hypothetical and cannot claim a live Gumroad product, link, or price. Daily generation and card validation fail closed before the public archive is changed.

## Sync Update Log

| Date | Commit / PR | Owner | Summary |
| --- | --- | --- | --- |
| 2026-12-16 | `268966a` | Cue | Added email code + password auth for `/shelf`, safe pod sharing migrations (`20261216000000` & `20261216000100`). |
| 2026-12-16 | `4680b5ac24c62fe973c99719254e854e6c53cc65` / [PR #9 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/9) | Gemini → Cue | Implemented Phase 1 TCGplayer safeguards and Pod balance foundation; added the GitHub-first handoff hub and issue template. |
| 2026-12-16 | `abecfda` | Cue | Completed Phase 2 affiliate-link wiring and added the daily Section 5 sync workflow; affiliate tracking remains unconfigured. |
| 2026-12-16 | Pending | Gemini → Cue | Added the Phase 3.5 Multi-Player Envelope Bundling & Bulk-Trade Worthiness spec. |
| 2026-12-17 | `03a5d7158a028f59fe641b59a73083e7342e5fd2` / [PR #10 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/10) | Cue | Published nine sourced journal expansions, verified Gallery focus-card artwork, and the required source-backed prerequisites and test repairs. Two unresolved focus-art entries remain unassigned. Exact release head passed 773 tests, type-check, and production build using installed script-equivalent binaries; pinned pnpm 10.4.1 was unavailable. The Section 5 source and main timestamps matched. |
| 2026-12-17 | [PR #12](https://github.com/krisaguero/MtgTracker-manus/pull/12) | Cue | Added owner-approved beginner guide at `/blog/welcome-to-magic-the-gathering`, Sol Ring cover, curated three-card related reads, targeted editorial references, and regression tests; separate editorial-review candidate unchanged. Using pnpm 10.4.1, all 775 tests, the TypeScript check, and production build passed; build showed only the existing large-chunk advisory. |
| 2026-12-17 | [PR #13](https://github.com/krisaguero/MtgTracker-manus/pull/13) | Cue | Added Wizards’ official MTG Arena download page and a friendly invitation to message Kris for a duel; no Arena ID or code is published. Only the approved article changed; the separate editorial-review candidate remains unpublished and untouched. Exact release head passed `pnpm test` (775 tests), `pnpm check`, and `pnpm build`; build shows the existing large-chunk advisory. |
| 2026-12-17 | `7d0c55002e9296fb0cd09a2822174cf8bac00c1f` / [PR #14 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/14) | Cue | Published five owner-approved MTG articles, corrected two existing live-date labels, and added the private owner-only Alesha connector with five reviewed variants. PR gates passed: 788 tests, type check, production build; private variant payloads verified and source row unchanged. |
| 2026-12-18 | `faa5e3d1f7bb717a57c3d19b15ed941fd1e708ee` / [PR #16 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/16) | Cue | Published the approved contextual-link refresh and JournalReading rendering fix for 47 posts, adding inline links and 2–3 related reads; removed the welcome post’s business-strategy passage while retaining the Daft Punk reference. Exact release head `6a08b59ad9997e6a9d43dedea7e0d15d4abf0198` passed `pnpm test` (793/793), `pnpm check`, and `pnpm build`; remote checks passed, Vercel preview was READY, and production deploy was triggered by the squash merge. The supplied Living Ledger Doc ID returned not found in connected Drive; Section 5 JSON remains at `2026-12-16T08:41:00-07:00` and was left unchanged. No Alesha routes/data were included. |
| 2026-12-19 | `3124650c4508a80bc0ba90c21091c3428f15fe28` / [PR #18 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/18) | Cue | Published the 18 supplied Classic Duel lists at [`/classic-duel-boxes`](https://mtg-tracker-manus-current.vercel.app/classic-duel-boxes) as a separate read-only browser (16×40, 2×60); no drafts were padded, and sealed C17 Dragons/Vampires remain outside scan/trade/pull workflows. Tested head `261bffcd9269af9262cdc7b05dc33a00e75348a4` passed `pnpm test` (796 tests across 158 files), `pnpm check`, and `pnpm build`; remote checks passed and the production deployment is READY. The linked Living Ledger source returned not found; Section 5 JSON remains at `2026-12-16T08:41:00-07:00` and was left unchanged. |
| 2026-12-19 | [PR #20](https://github.com/krisaguero/MtgTracker-manus/pull/20) | Cue | Added a public Gemini-ready Markdown reference at `/gemini/MTG_Tracker_Battle_Box_Gemini_Reference.md`, linked it from `/battle-box`, and removed 18 Google Docs source links from the public copy. The reference contains public deck data and a daily prompt recipe; automatic Gemini generation/publishing is a separate follow-up. Code head `ef835ece3f68ebdcdbbf425445b5329106e75fff` passed `pnpm test` (796 tests across 158 files), `pnpm check`, and `pnpm build`; build retained existing dynamic-import and large-chunk warnings. |
| 2026-12-19 | `799125c4d3d89653bcefc72b57a3530b75aade30` / [PR #21 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/21) | Cue | Added the 9:15 Pacific weekly-pod automation, public project review queue, and review-only editorial drafts at [`/daily-gemini-ideas`](https://mtg-tracker-manus-current.vercel.app/daily-gemini-ideas). The tested tree (`b86aca7f26f2dc8253ac750e04426528648e4a42`) passed `pnpm test` (817 tests across 159 files), `pnpm check`, and `pnpm build` with the existing large-chunk advisory; remote PR checks passed and the production deployment is READY. First manual [run](https://github.com/krisaguero/MtgTracker-manus/actions/runs/50557386301) failed closed because Gemini returned a 58-card deck; no candidate was published, and a bounded-retry fix is in progress. A fresh read of the linked Living Ledger document returned not found; Section 5 remains `2026-12-16T08:41:00-07:00` and was not changed. |
| 2026-12-19 | `dc37a616adc3e6788d3940ea13cb0eee7e1d8bf1` / [PR #23 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/23) | Cue | Added up to three bounded, fail-closed Gemini candidate attempts with validation feedback. Exact tested head `4bb19f6658e76ece48afdc6a38b6156e548fb976` passed `pnpm test` (819 tests across 159 files), `pnpm check`, and `pnpm build`; remote checks passed and the production deployment is READY. The next manual [run](https://github.com/krisaguero/MtgTracker-manus/actions/runs/50558911177) failed closed because Scryfall returned the canonical two-face name for the real front-face name Delver of Secrets; no candidate was published. A narrowly scoped double-faced-card validation fix is in progress. |
| 2026-12-19 | `8aea8ef731f7aac6776c6ff8935d8f45e7e42bea` / [PR #25 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/25) | Cue | Accepted exact Scryfall double-faced card or face names, retained canonical names, and guarded copy limits and novelty against aliases. Exact tested head `32394d2f67f089e783b03149c1ee138a45b98b63` passed `pnpm test` (824 tests across 159 files), `pnpm check`, and `pnpm build`; remote checks passed. The next manual [run](https://github.com/krisaguero/MtgTracker-manus/actions/runs/50559704638) failed closed because Scryfall returned a future printing of Island despite earlier printings. The public archive remains empty; an earlier-print validation fix is in progress. |
| 2026-12-19 | `058e83b9ce8d7b04948b2c580b2134112f63365f` / [PR #26 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/26) | Cue | Checked Scryfall's matching oracle printing history to validate an actual printing released by the Pacific publication date, rather than rejecting cards whose named lookup selects a future reprint. Exact tested head `3c3309307f36d4e89bdff0273a35ae61e432b216` passed `pnpm test` (826 tests across 159 files), `pnpm check`, and `pnpm build`; remote checks passed. The next manual [run](https://github.com/krisaguero/MtgTracker-manus/actions/runs/50560400635) passed deck validation but failed closed on invalid companion support-angle formatting; no candidate or draft was published. A fix to isolate editorial draft failures from validated pod publication is in progress. |
| 2026-12-19 | `9478f3b35dceda6342212780a5b8b7e305958491` / [PR #27 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/27) | Cue | Isolated review-only editorial draft failures from validated pod publication; skipped drafts are retried on later runs without weakening editorial validation. Exact tested head `ffaebcb2c7f990b642798c1c97b3e0868dee7d03` passed `pnpm test` (828 tests across 159 files), `pnpm check`, and `pnpm build`; remote checks passed. The next manual [run](https://github.com/krisaguero/MtgTracker-manus/actions/runs/50561391825) succeeded and committed public archive `e454a32efb458a70b36f7a777aaf9c8bb3d7afdd`: week `2026-12-14` has two validated 60-card candidates and one Needs review project. The companion draft was skipped because its support angle failed validation; no editorial draft exists yet. Verify the action-created production deployment and first scheduled run. |
| 2026-12-22 | `19bc8aa83e045dcb31041762130c054575190b59` / [PR #31 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/31) | Cue | Published the approved Wilds of Eldraine Battle Box Hub block with the two free 2-page PDFs, all six artist credits, the exact Fan Content Policy notice, and a checkout-free Coming Soon catalog card with an empty Gumroad URL. Tested head `d3f181084c0e1eef836a43ecc7ae73021fc5df34` passed `pnpm test` (831 tests across 161 files), `pnpm check`, and `pnpm build` (existing large-chunk advisory); remote checks passed. Vercel preview and production deployments are READY; the preview renders the release block, and both public PDF links open as 2-page files. No paid PDFs, private inventory, or internal handoff material were published; PR #30 remains open and separate. |
| 2026-12-30 | `73e183d9ebc761cdce47439dc75f79d0d3b27296` / [PR #43 (merged)](https://github.com/krisaguero/MtgTracker-manus/pull/43) | Cue | Published only the three approved Nauctis/graveyard articles: [Nauctis preview](https://mtg-tracker-manus-current.vercel.app/blog/nauctis-casual-tables-preview), [graveyard guide](https://mtg-tracker-manus-current.vercel.app/blog/why-bigger-graveyards-make-better-games), and [sea-monster rules guide](https://mtg-tracker-manus-current.vercel.app/blog/sea-monster-rules-smooth-table-nights). Added unique crawler-visible title, description, canonical, publish date, slug, and Open Graph metadata for those routes; sitemap and RSS add exactly these three. Parts 9–10 remain private and unlinked; no other drafts, private inventory, prices, or margins were exposed. Scryfall artwork credits and the site-wide Fan Content Policy notice remain visible. The full suite passed (861/861 across 163 files), as did `pnpm check` and `pnpm build`; PR checks passed and the production deployment for this merge is READY. No ledger data was changed. |
