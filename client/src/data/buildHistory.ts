/* Archived roadmap history moved to /changelog. */
const majorFeaturesTimeline = [
  { title: "My Shelf · Private inventory snapshots, ownership coverage & safe pod trades", links: [{ href: "/shelf", label: "Open My Shelf" }] },
{ title: "v1.3 Period Battle Boxes (5+2), Clancey Remote Care Package, 32-Identity Color Pie Map, Deck Builder Persona, Skip-the-Box Tracker & Nightly Spoiler Sync", links: [{ href: "/battle-box", label: "Battle Box (/battle-box)" }, { href: "/roadmap", label: "Roadmap (/roadmap)" }] },
  { title: "Homepage Catalog-First Redesign", links: [{ href: "/", label: "Homepage (/)" }] },
  { title: "v1.2 Ink & Grit + Midnight Playmat + Cross-Site Intelligence & Tabletop Workbench", links: [{ href: "/", label: "Explore v1.2 (/)" }] },
  { title: "Site-Wide SEARCH ⌘K (Sets, Blog, Commanders, Cards & Recent History)", links: [{ href: "/deck-gallery", label: "Deck Gallery (/deck-gallery)" }] },
  { title: "Site-Wide Makes It Hum · Engine Cards & Decklist Flags", links: [{ href: "/battle-box", label: "Battle Box (/battle-box)" }] },
  { title: "5-Part Commander Precon Swerve Blog Series + .txt Exports", links: [{ href: "/blog", label: "Blog Series (/blog)" }] },
  { title: "Precon Swerve Part 1–5 Deck Archive Indexing & DeckPlaytestWidgets", links: [{ href: "/deck-gallery?q=Precon+Swerve", label: "Precon Swerve Decks" }] },
  { title: "Borg Cube Zero-Dollar 100-Card Commander Build", links: [{ href: "/deck-gallery/borg-cube-zero-dollar-collective", label: "Borg Cube Build" }] },
  { title: "Star Trek Zero-Cut Battle Box", links: [{ href: "/battle-box/star-trek-zero-cut", label: "Star Trek Battle Box" }] },
  { title: "Brawlternatives 1v1 Grid & Mazirek Fixes", links: [{ href: "/brawl-box", label: "Brawlternatives (/brawl-box)" }] },
  { title: "Market Watch, Movers & Precon Studio Cleanup", links: [{ href: "/market-watch", label: "Market Watch (/market-watch)" }, { href: "/precon-studio", label: "Precon Studio (/precon-studio)" }] },
];


type CueSkillLogEntry = {
  title: string;
  status: string;
  skills: string[];
  detail: string;
  links?: Array<{ href: string; label: string; external?: boolean }>;
};

const cueSkillLog: CueSkillLogEntry[] = [
  {
    title: "My Stuff accessibility and account-sync review",
    status: "Draft PR · review only",
    skills: [
      "my-stuff-a11y-privacy-qa",
      "supabase-postgres-best-practices",
      "supabase-rls-policies",
    ],
    detail:
      "PR #50 passed 918 tests, typecheck, and build. An earlier local pgTAP result is recorded as 27/27; its exact output was not retained, and a fresh rerun could not start. The PR is not merged or deployed.",
    links: [
      {
        href: "https://github.com/krisaguero/MtgTracker-manus/pull/50",
        label: "Review PR #50",
        external: true,
      },
    ],
  },
  {
    title: "Daily pricing refresh audit",
    status: "Audit only · no code change",
    skills: ["mtg-daily-pricing-sync"],
    detail:
      "The audit recommends an isolated daily pricing slice and checks that can avoid redundant refresh work and catch incomplete data. No code or PR was created, so this remains a proposal rather than a shipped optimization.",
    links: [{ href: "/market-watch", label: "Open the current Market Watch" }],
  },
  {
    title: "Shareability, schema, and feature-intake audit",
    status: "Audit in progress",
    skills: [
      "shareability-and-og-cards",
      "schema-versioning-and-extensibility",
      "repo-agents-md-and-feature-intake",
    ],
    detail:
      "Review of social previews, schema evolution, and repository feature-intake guidance is still underway. No final audit result or code change is recorded yet.",
  },
];

type VerifiedMilestone = { date: string; commit?: string; title: string; detail: string; path: string; sourceHref?: string; route?: { href: string; label: string } };

const buildTimeline: VerifiedMilestone[] = [
  { date: "Jul 28, 2026 · release note", title: "v1.1.0 · Commander Passport, active builds & purchase planning", detail: "The dated changelog records active-deck win/tuning notes, Next Best Purchases, and the dual-inventory Dupe-Decks/Arena-Morph toolset. This is a release-note date, not a deployment timestamp.", path: "CHANGELOG.md · [1.1.0] — 2026-07-28", sourceHref: "https://github.com/krisaguero/MtgTracker-manus/blob/main/CHANGELOG.md" },
  { date: "Aug 20, 2026 · release note", title: "v1.2.0 · daily market pipeline & collection-aware precon views", detail: "The dated changelog records the MTGJSON daily movers collector, generated snapshots, collection-aware hide-owned filtering, Commander precon decklists, and reliability fixes. This is a release-note date, not a deployment timestamp.", path: "CHANGELOG.md · [1.2.0] — 2026-08-20", sourceHref: "https://github.com/krisaguero/MtgTracker-manus/blob/main/CHANGELOG.md" },
  { date: "Aug 22, 2026 · release notes", title: "v1.2.1–v1.2.3 · artwork, pricing coverage & archive reliability", detail: "Three dated changelog entries record improved card artwork, market/index coverage, deduplicated Commander printings, and regression-tested collection and image loading. These are release-note dates, not deployment timestamps.", path: "CHANGELOG.md · [1.2.1–1.2.3] — 2026-08-22", sourceHref: "https://github.com/krisaguero/MtgTracker-manus/blob/main/CHANGELOG.md" },
  { date: "Oct 16, 2026 · release note", title: "v1.2.4 · source-dated market intelligence & production roadmap", detail: "The dated changelog records separated market-data windows, read-only historical research with source dates, privacy safeguards, and roadmap status boundaries. This is a release-note date, not a deployment timestamp.", path: "CHANGELOG.md · [1.2.4] — 2026-10-16", sourceHref: "https://github.com/krisaguero/MtgTracker-manus/blob/main/CHANGELOG.md" },
  { date: "Oct 15, 2026 · 19:55:34 -0700", commit: "8169a09cca54fcd21a455a5e503c49fd8aa239b3", title: "Private workspace backup and market updates", detail: "Added private workspace authentication/backup surfaces, local data controls, and market-data updates. The timestamp is the verified commit time; source history does not prove a production deployment.", path: "client/src/components/SupabaseWorkspaceBackup.tsx · client/src/lib/supabaseWorkspaceSync.ts · client/src/lib/dailyPostEngine.ts" },
  { date: "Oct 16, 2026 · 06:53:55 -0700", commit: "4ff5326184b905e3c6c2f74788ad483a2f613c05", title: "Privacy-safe precon upgrade guides", detail: "Added privacy-safe precon upgrade-guide data and UI with research provenance, tests, and Commander Deck integration. Implementation/source evidence only; deployment is not evidenced.", path: "client/src/data/commanderPreconUpgradeGuides.ts · client/src/components/PreconUpgradePaths.tsx" },
  { date: "Oct 16, 2026 · 16:55:58 -0700", commit: "c397ea02c461f353c79d7e28e902777063228367", title: "Privacy-first collection and duplicate tooling foundation", detail: "Added ManaBox parser code/tests, local collection integration, the Dupe-Decks page, and duplicate-engine tests. Implementation/source evidence only; deployment is not evidenced.", path: "client/src/lib/manaboxParser.ts · client/src/lib/dupeDecksEngine.ts · client/src/pages/Collection.tsx", route: { href: "/collection", label: "Collection tools" } },
  { date: "Oct 16, 2026 · 19:58 -0700", commit: "d396b41130fee14e9388fd1925ed4339762bbf032", title: "Market-data trust and initial-load weight release commit", detail: "Improved market-data trust and initial-load weight with provenance labels, a dated read-only Market Watch snapshot, separated historical reports, paused synthetic morning-report behavior, and source-dated mover rows. Release/source evidence only; not proof of production deployment.", path: "release commit · market-data and loading files", route: { href: "/market-watch", label: "Market Watch" } },
  { date: "Oct 17, 2026 · 14:25:44 -0700", commit: "81ba59b504388d2efad4f98bf8cfb5fd3877a080", title: "Audited historical replay and Notion read-only evidence added", detail: "Added audited historical dip replay and outcome-evidence artifacts, including verified-history JSON and UI. The authorized Notion prediction-review check is read-only; pending records remain separate from the tracker-generated ledger.", path: "client/public/verified-history-evidence.json · client/src/components/VerifiedHistoricalEvidence.tsx" },
  { date: "Oct 17, 2026 · 15:08:34 -0700", commit: "67f0a5b7a22ccd428b810d7ced1801603de7e842", title: "Dated market chronology and signal route unified", detail: "Unified dated reports into a market chronology, added the October 16 brief, and updated the archive/research feed. Route paths are source evidence, not proof of production reachability.", path: "client/src/data/marketChronology.ts · client/src/pages/MarketResearchFeed.tsx", route: { href: "/market-reports", label: "Market reports" } },
  { date: "Oct 17, 2026 · 17:32:33 -0700", commit: "267941ecf3e579abc651e54a3da16ff7c33abe6e", title: "Custom Marchesa 60-card Brawlternative preview", detail: "Expanded Brawlternative with Marchesa, the Black Rose as a custom 60-card Grixis Commander-preview deck. It is explicitly not official Brawl or regulation Commander.", path: "client/src/data/brawlBox2026.json · client/src/pages/BrawlBox.tsx", route: { href: "/brawl-box", label: "Brawl Box" } },
  { date: "Oct 17, 2026 · 21:13:05 -0700", commit: "551b365d84fa3478d63ef2ebba2464b4c98ed04a", title: "Taigam and labeled public Brawlternative work in progress", detail: "Added Taigam-related publication updates, reviewed deck data, unresolved-name handling, and publication/detail-page tests. Count, identity, strategy, and work-in-progress caveats remain explicit.", path: "client/src/data/brawlBox2026.json · client/src/pages/BrawlDeckDetail.tsx", route: { href: "/brawl-box", label: "Brawl Box" } },
  { date: "Oct 18, 2026 · 08:02:05 -0700", commit: "4f07b4cc1c8e55e366b40e05edf87f0e56604de9", title: "Retro Battle Box detail pages and visual strategy bundles", detail: "Introduced the Battle Box deck-detail route, strategy/reference data, visual spoiler support, and validation for shared casual 1v1 non-Commander lists.", path: "client/src/App.tsx · client/src/pages/BattleBoxDeckDetail.tsx", route: { href: "/battle-box", label: "Battle Box" } },
  { date: "Oct 18, 2026 · 11:07:57 -0700", commit: "ab5f3a7093f15e08fa7ac80637fa2d2ba603d2c4", title: "Private collection directory and owner-only inventory import", detail: "Expanded collection import into a private directory workflow with owner-only inventory support, provenance/storage helpers, set-directory pages, and duplicate-engine updates. Route paths are source evidence, not live-route proof.", path: "client/src/components/PrivateInventoryImport.tsx · client/src/pages/CollectionSetDirectory.tsx", route: { href: "/collection/sets", label: "Set directory" } },
  { date: "Oct 31, 2026 · 15:11:29 +0000", commit: "0530d74c5d7896db8e3baad6d7221389c5af87e3", title: "Complete decks detected from card inventory", detail: "Added focused complete-deck detection from card inventory and wired it into Commander precon library/deck views. Source evidence only; deployment is not evidenced.", path: "client/src/lib/inventoryDeckCompletion.ts · client/src/pages/CommanderPreconLibrary.tsx" },
  { date: "Nov 2, 2026 · 00:34:22 +0000", commit: "d6e6cc625dba24655823e6ac0911ca57bcca684f", title: "Compact 25-mover watch terminal added", detail: "Added an asynchronously loaded Market Watch terminal with 25 ranked movers, filtering, sorting, expandable research context, and dated deep dives. Deployment is not evidenced.", path: "client/src/components/MarketWatchTerminal.tsx · client/src/pages/MarketResearchFeed.tsx", route: { href: "/market-watch", label: "Market Watch" } },
  { date: "Nov 2, 2026 · 02:51:53 +0000", commit: "18fcc87d0c65447c7795f90dc66db63719fed8a3", title: "Final 100-card precon deck diff builder", detail: "Added exact additions/cuts from verified bridge surplus, Commander size and singleton warnings, and final-list export in the precon portfolio workspace.", path: "client/src/lib/deckDiffBuilder.ts · client/src/components/DeckDiffBuilder.tsx", route: { href: "/precon-portfolio", label: "Precon portfolio" } },
  { date: "Nov 7, 2026 · 16:38:37 -0700", commit: "7e1845e54a5ddd7fd091ff22e7d4fa4a58745732", title: "Approved Deck Gallery and Robogles showcase", detail: "Added the public Deck Gallery dataset, page, tests, navigation, and route definitions. Source route evidence is not production deployment evidence.", path: "client/public/data/deck-gallery.json · client/src/pages/DeckGallery.tsx", route: { href: "/deck-gallery", label: "Deck Gallery" } },
  { date: "Nov 7, 2026 · 22:00:26 -0700", commit: "20e750d54a67356fb4a31b41f4d8f24fb184098b", title: "Public deck browsing and mobile layouts improved", detail: "Expanded Commander and gallery browsing, image fallback/URI support, and public browse state with focused tests. No production deployment evidence was found.", path: "client/src/pages/CommanderLibrary.tsx · client/src/pages/DeckGalleryDetail.tsx", route: { href: "/deck-gallery", label: "Browse decks" } },
  { date: "Nov 9, 2026 · 03:50:17 +0000", commit: "5b82a57149e3e9a7127eb615212a666bca75e53c", title: "Separate Star Trek Brawlternative Box page", detail: "Created ten custom 60-card concepts and four starter builds with explicit 25-life/no-commander-damage house rules, separate from the Star Trek Campaign Box.", path: "client/src/pages/StarTrekBrawlternativeBox.tsx", route: { href: "/star-trek-brawlternative-box", label: "Star Trek Brawlternative" } },
  { date: "Nov 10, 2026 · 13:33:33 +0000", commit: "38a1f8719a22ad9049a09e5344c486beb252ecc9", title: "Public Deckbox archive layer explained", detail: "Documented the transparent Deckbox source layer while excluding private inventory, ownership, reservations, account workspace data, and collection-derived recommendations.", path: "client/src/pages/DeckboxArchiveWhyPublicNov10.tsx", route: { href: "/market-report/deckbox-archive-why-public-2026-11-10", label: "Read archive note" } },
  { date: "Dec 12, 2026 · 16:33:41 -0700", commit: "80fd79a6df47f40390f0d3ac7a7eee7d443112ed", title: "Account Shelf CSV inventory importer", detail: "Added local CSV inventory import, duplicate-file detection, merge/replace handling, import history, local JSON backup/restore, and a local-shelf/optional-cloud-backup distinction.", path: "client/src/pages/AccountShelf.tsx", route: { href: "/shelf", label: "My Shelf" } },
  { date: "Dec 12, 2026 · 16:35:40 -0700", commit: "d54de7dd2c2b7d80503c8f9d9b77cda38629f1f7", title: "My Shelf route wiring", detail: "Wired AccountShelf into /shelf. Source route registration is not proof that the route is deployed or reachable in production.", path: "client/src/App.tsx · /shelf", route: { href: "/shelf", label: "Open source route" } },
  { date: "Dec 12, 2026 · 17:20:44 -0700", commit: "1b796e34758ac777253a06648cf7ad6e40be1ffc", title: "All Commander precons merged into the gallery loader", detail: "Broadened Commander discovery with archive and MTGJSON precon catalog entries, normalized slugs, deduplication, and 100-card lists with commanders included.", path: "client/src/lib/deckGallery.ts · commander archive and MTGJSON catalog", route: { href: "/deck-gallery", label: "Open gallery" } },
  { date: "Dec 14, 2026 · 20:57:31 -0700", commit: "292f0333d8d3b60dbf281e3e7b6440878e74241a", title: "Commander concept shelf added to Deck Gallery", detail: "Added the concept shelf component/page, shared data, tests, and /deck-gallery/concepts route integration. Route evidence is not deployment evidence.", path: "client/src/pages/DeckGalleryConcepts.tsx · client/src/components/SharedConceptShelf.tsx", route: { href: "/deck-gallery/concepts", label: "Concept shelf" } },
  { date: "Dec 16, 2026 · 09:17:12 -0700", commit: "64133e31a0f81c5a0135749ade61c4c80165bddd", title: "Living precon radar ledger wired into market pages", detail: "Added the public precon radar ledger, parser/UI, and integrations into Commander Market Index, Daily Movers, and Market Desk. No successful production deployment is claimed.", path: "client/public/data/precon-radar-ledger.json · client/src/lib/preconRadarLedger.ts · client/src/components/PreconUpgradeLedger.tsx", route: { href: "/movers", label: "Daily Movers" } },
  { date: "Dec 16, 2026 · 11:36:09 -0700", commit: "ecfca46ad6c3372da22addfb0d8830de10ddb744", title: "Private inventory snapshots and safe pod access/trades", detail: "Added private snapshots, owner-scoped inventory handling, duplicate name/count-only sharing, preference controls, row-level security, and two-party trade procedures. Repository history contains no deployment record proving rollout.", path: "supabase/migrations/20261216000000_private_inventory_snapshots.sql · client/src/pages/PodTradingHub.tsx", route: { href: "/shelf", label: "My Shelf" } },
  { date: "Dec 16, 2026 · 12:42:00 -0700", commit: "268966ad0e370f6285f753fc3b1ab29090d92159", title: "Password and email-code authentication for My Shelf", detail: "Extended workspace sync/auth with password sign-in, account creation, email-code/link sign-in, password setting, and session-backed private inventory access. Credentials and account data are not included; deployment is not evidenced.", path: "client/src/lib/supabaseWorkspaceSync.ts · client/src/components/SupabaseWorkspaceBackup.tsx", route: { href: "/shelf", label: "My Shelf" } },
];


export { cueSkillLog, buildTimeline, majorFeaturesTimeline };
