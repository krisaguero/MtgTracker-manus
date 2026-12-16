import {
  ArrowRight,
  Award,
  CheckCircle2,
  CircleDashed,
  Cloud,
  Database,
Download,
Upload,
  FileSpreadsheet,
  GitBranch,
  HardDrive,
  Lock,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { Link } from "wouter";
import { isDeckGalleryWip, loadDeckGallery, type DeckGalleryEntry } from "@/lib/deckGallery";

declare const __PRODUCTION_GIT_COMMIT_SHA__: string;

const productionCommitSha =
  typeof __PRODUCTION_GIT_COMMIT_SHA__ === "string"
    ? __PRODUCTION_GIT_COMMIT_SHA__
    : "";

const BASIC_LAND_NAMES = new Set([
  "Plains",
  "Island",
  "Swamp",
  "Mountain",
  "Forest",
  "Wastes",
]);

type AchievementBadge = {
  id: string;
  title: string;
  description: string;
  storageHint: string;
  unlocked: boolean;
};

type HallOfFameCard = {
  name: string;
  deckCount: number;
};

function readLocalAchievements(): AchievementBadge[] {
  let hasTheme = false;
  let hasHand = false;
  let hasWatchlist = false;
  let hasSurgeon = false;

  try {
    if (typeof window !== "undefined" && window.localStorage) {
      hasTheme = Boolean(window.localStorage.getItem("mtgtracker-ach-theme"));
      hasHand = Boolean(window.localStorage.getItem("mtgtracker-ach-hand"));
      hasWatchlist = Boolean(
        window.localStorage.getItem("mtgtracker-ach-watchlist")
      );
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (
          key &&
          (key.startsWith("mtgtracker-notes-") ||
            key.startsWith("mtgtracker-lent-"))
        ) {
          hasSurgeon = true;
          break;
        }
      }
    }
  } catch {
    // Ignore localStorage access errors in restricted environments
  }

  return [
    {
      id: "theme",
      title: "Theme Explorer",
      description:
        "Switched between Ink & Grit and Midnight Playmat themes.",
      storageHint: "mtgtracker-ach-theme",
      unlocked: hasTheme,
    },
    {
      id: "hand",
      title: "Opening Hand Goldfisher",
      description:
        "Tested a 7-card opening hand in the Deck Playtest Workbench.",
      storageHint: "mtgtracker-ach-hand",
      unlocked: hasHand,
    },
    {
      id: "watchlist",
      title: "Price Drop Watcher",
      description:
        "Starred a card in your browser-local Market Watch watchlist.",
      storageHint: "mtgtracker-ach-watchlist",
      unlocked: hasWatchlist,
    },
    {
      id: "surgeon",
      title: "Deck Surgeon",
      description:
        "Saved custom deck notes or tracked lent-out cards locally.",
      storageHint: "mtgtracker-notes-* / mtgtracker-lent-*",
      unlocked: hasSurgeon,
    },
  ];
}

const shippedItems = [
  // Keep the key storage terminology explicit for the roadmap contract: browser-dependent quotas.
  {
    title: "Q4 preorder risk monitoring",
    detail:
      "Product-level catalog for Star Trek Commander and Mystery Booster Commander Edition, release-risk dashboard, source-driven price coverage, volatility thresholds, marketplace links, no-chase guardrails, daily alert workflow, and weekly Q4 brief automation. Current seeded records intentionally remain awaiting retailer observations rather than inventing prices.",
  },
  {
    title: "ManaBox collection import and matching",
    detail:
      "Import a ManaBox CSV or text list, resolve printing matches, and use local ownership across set and Commander views. Collection rows stay in this browser unless a user separately chooses the manual backup flow.",
  },
  {
    title: "My Shelf: private inventory and safe pod access",
    detail:
      "Authenticated private-inventory snapshots and CSV imports; inventory counts; deck ownership and coverage; and confirmation before replacing a changed CSV pair. Pod sharing exposes duplicate card names and counts only, and every trade requires both parties to approve and complete it. Raw scans, scan-derived holdings, and personal account details stay private. Site OAuth and Supabase inventory sign-in are separate; true single sign-on and intended-account verification/linking remain outstanding, so sharing is not active for those accounts.",
    href: "/shelf",
    label: "Open My Shelf",
  },
  {
    title: "Collection and Commander workspace",
    detail:
      "Set goals, exact-variant wishlists, duplicate/trade piles, Commander Passport records, saved precon lists, duel inventories, valuation history, and deck workshop tools are available locally. Continuous account sync is not enabled.",
  },
  {
    title: "Public Deck Matrix",
    detail:
      "A read-only shelf of approved, sanitized deck-route snapshots, with published summaries, lists, and review notes in one place.",
    href: "/deck-matrix",
    label: "Open the Deck Matrix",
  },
  {
    title: "Retro Battle Box and Brawlternatives",
    detail:
      "The non-Commander 9-deck Battle Box includes local inventory queues and print/CSV export. Brawlternatives are separate, non-tuned Commander-preview concepts—not official Magic Brawl—and keep scan-derived ownership out of public data.",
  },
  {
    title: "Source-dated public market research",
    detail:
      "Browse historical mover rows, dated research reports, official product announcements, and the MTGJSON Commander price index with source dates and coverage counts. These static snapshots are not live quotes.",
  },
  {
    title: "Private mover watchlist",
    detail:
      "Star cards in the imported market snapshot and revisit a personal watchlist stored in this browser; it is not currently shared with other users.",
  },
];

const privateDataBoundaryItems = [
  "Raw scans, scan-derived holdings, and personal account details remain private and are never included in public roadmap or market bundles. My Shelf inventory is account-gated; pod sharing exposes duplicate card names and counts only.",
  "BYOK keys are session-scoped and are not embedded in public data. AI generation requires the user to opt in and explicitly generate; collection card names are not sent in that provider request.",
  "My Shelf private-inventory snapshots/imports and the manual workspace JSON backup are separate flows. Inventory access uses Supabase inventory sign-in; manual JSON export/restore remains browser-local and user-triggered.",
  "Site OAuth and Supabase inventory sign-in are separate: true single sign-on and intended shared-account verification/linking are not complete, so those accounts are not yet active for pod sharing.",
  "The new public Market Watch snapshot contains only dated research, exact-printing signal fields, official announcements, review outcomes, and public citations. Workspace IDs, relations, and personal records are excluded.",
];

const plannedItems = [
  {
    title: "Connect retailer observation adapters",
    detail:
      "The catalog and scoring layer are live, but retailer observations are not fabricated. Next implementation phase: add approved source adapters or authenticated feeds for product-level prices, availability, regional status, and completed-sales evidence.",
  },
  {
    title: "Persist alert lifecycle and prediction outcomes",
    detail:
      "Extend the append-only research ledger with detected, acknowledged, reviewed, resolved, and false-positive states, then link product alerts to weekly reports and prediction reviews.",
  },
  {
    title: "Production notification delivery",
    detail:
      "The GitHub workflows support optional webhook delivery through repository secrets. Email, Discord, or Slack delivery still requires a configured destination and should be enabled only after the user chooses the channel.",
  },
  {
    title: "Shared Battle Box review & publishing backend",
    detail:
      "Before any user-submitted build appears to other visitors, design and explicitly authorize a dedicated shared review/publishing backend with validation, moderation, privacy rules, and an attribution workflow. Builds may be featured or remixed only with visible author/source credit, and remixes must preserve the original author’s credit. The current form only saves a private browser draft or exports JSON; it does not publish. Supabase settings and schema are unchanged for this static feature.",
  },
  {
    title: "Expand Brawlternatives",
    detail:
      "The local Brawlternatives prototype starts with two precon-themed Commander-preview concepts. Future additions should be user-supplied, retain non-tuned/half-built status, and receive count, card-name, color-identity, and legality review. This custom alternative is not official Magic Brawl; the 2026 Retro Battle Box remains a separate non-Commander 1v1 set.",
  },
  {
    title: "More collection import formats",
    detail:
      "Add source-specific adapters for other exports (candidate sources include Moxfield, Archidekt, and Deckbox), with a mapping preview, clear parse errors, duplicate handling, and printing-level matching. These are ideas, not supported imports today.",
  },
  {
    title: "Large-collection storage that can grow",
    detail:
      "Move larger browser-local workspaces from localStorage to IndexedDB, handle quota errors explicitly, and benchmark real export files before setting supported collection sizes.",
  },
  {
    title: "Managed account sync beyond manual backup",
    detail:
      "My Shelf private-inventory snapshots/imports are shipped, but they are separate from the browser-local workspace and do not provide account-wide sync. Site OAuth and Supabase inventory sign-in remain separate; true single sign-on and verified linking for intended shared accounts are still outstanding. Any broader sync needs explicit consent, export, conflict handling, deletion and retention rules, and a local-only mode.",
  },
  {
    title: "Community watchlist, without public user profiles",
    detail:
      "Let users separately opt in to anonymous card-level watch signals. Show aggregate watcher counts and changes over time—not usernames, personal watchlists, collection contents, or who owns a card.",
  },
];

const ecosystemBuildQueue = [
  { title: "Sealed precon ownership graph", detail: "Connect sealed product records to expected deck contents, then track sealed, opened, partially reconciled, and fully reconciled states without conflating them with scanned ownership." },
  { title: "Exact-printing confidence queue", detail: "Route ambiguous scans and name-only imports through a review queue that records set, collector number, finish, language, condition, and confidence before committing a card identity." },
  { title: "Owned-aware upgrade planner", detail: "Label recommendations as already owned, in another deck, inside sealed product, missing, or candidate, then calculate incremental purchase cost rather than replacement cost." },
  { title: "Physical transfer optimizer", detail: "Allocate copies among decks, binders, trade, sale, and precon-derived stock while protecting only copies and preserving reversible transfer history." },
  { title: "Market and decision audit trail", detail: "Attach source, timestamp, exact printing, freshness, confidence, and user overrides to prices, signals, recommendations, and prediction outcomes." },
  { title: "Progressive inventory workspace", detail: "Keep the first view focused on owned, missing, sealed, scanned, allocated, and next action; reveal printing, location, condition, and provenance only when expanded." },
  { title: "Scanner-agnostic intake hub", detail: "Support ManaBox, Dragon Shield, Delver Lens, TCGplayer, CSV, text, and decklist inputs through previewable adapters with parse, duplicate, and metadata-loss reports." },
  { title: "Precon upgrade and substitution ledger", detail: "Version upgrade plans against a specific product and inventory snapshot, tracking added, cut, borrowed, substituted, purchased, returned, and reverted cards." },
  { title: "Transfer-first procurement planner", detail: "Check internal copies, inactive decks, duplicates, and unopened products before producing marketplace purchase links or seller/cart comparisons." },
  { title: "Privacy-aware sharing and export", detail: "Offer read-only deck, precon, inventory, missing-card, and research links with controls for hiding quantity, location, acquisition cost, and valuation." },
  { title: "Three-ledger portfolio views", detail: "Keep acquisition cost, estimated current value, and deck/precon replacement cost visibly separate, with exact versus unresolved printing filters." },
  { title: "Import interoperability test harness", detail: "Show parsed, resolved, ambiguous, rejected, duplicate, and metadata-lost records for every supported source before the user commits an import." },
];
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

const buildTimeline = [
  {
    date: "Dec 16, 2026",
    commit: "ecfca46",
    title: "My Shelf shipped: private inventory and safe pod trades",
    detail:
      "Production release: authenticated private-inventory snapshots and CSV imports, inventory counts, deck ownership/coverage, changed-CSV replacement confirmation, duplicate-name/count-only pod sharing, and two-party trade approval/completion. Site OAuth remains separate from Supabase inventory sign-in; true single sign-on and intended shared-account verification/linking remain outstanding.",
    status: "Shipped",
    href: "/shelf",
    label: "Open My Shelf",
  },
  {
    date: "Dec 12, 2026",
    commit: "v1.3",
    title: "v1.3 Period Battle Boxes (5+2), Clancey Remote Care Package & Collection Telemetry",
    detail:
      "Shipped 5+2 Period Battle Boxes (Jank Tank & Clancey Remote Care Package with Era/Vibe filters and Copy Remote Kit), 32-Identity Color Pie Map, Deck Builder Persona, Skip-the-Box Tracker, Nightly Spoiler Sync, and 1-Click localStorage Backup JSON export/restore.",
    status: "Major Milestone",
    href: "/battle-box",
    label: "Explore v1.3 Battle Boxes",
  },
  {
    date: "Dec 11, 2026",
    commit: "v1.2",
    title: "v1.2 Ink & Grit + Midnight Playmat + Cross-Site Intelligence & Tabletop Workbench",
    detail:
      "Full v1.2 expansion: dual v1.2 Ink & Grit & Midnight Playmat themes, Cross-Site Intelligence (expanded SEARCH ⌘K across Sets, Blog, Commanders, Cards & Recent History, Market Watch, and Deck Archive Hall of Fame), and the Tabletop Workbench (DeckPlaytestWidgets 7-card Opening Hand tester & Print Pull-List, Makes It Hum engine flags, local deck notes/lending tracking, and the Commander Precon Swerve series).",
    status: "Major Milestone",
    href: "/",
    label: "Explore v1.2 Live",
  },
  {
    date: "Oct 31",
    commit: "94820ec → 00f97a1",
    title: "Collection intelligence became the foundation",
    detail: "Cross-precon coverage, conflict-aware workspace sync, automatic full-deck detection, and authoritative color identities turned the tracker from a card catalog into a collection-aware operating system.",
    status: "Shipped",
    href: "/precon-collection",
    label: "Open collection command center",
  },
  {
    date: "Nov 1",
    commit: "1937593 → e2d3151",
    title: "Invisible Woman became a real upgrade project",
    detail: "The Fantastic Four work gained a detailed Wall conversion path, card spotlight imagery, budget lanes, and an editorial explanation of why Invisible Woman wants toughness-based pressure rather than generic goodstuff.",
    status: "Shipped",
    href: "/blog/invisible-woman-build-the-wall",
    label: "Read the Invisible Woman article",
  },
  {
    date: "Nov 1",
    commit: "10d068b → 61ab8cb",
    title: "Transfers and announcements became repeatable workflows",
    detail: "The Simic/Dimir transfer optimizer, spoiler/precon announcement watcher, and cross-deck upgrade bridges established the next-action layer: move cards internally before buying more.",
    status: "Shipped",
    href: "/precon-portfolio",
    label: "Open the portfolio workspace",
  },
  {
    date: "Nov 2",
    commit: "dc36d49 → d6e6cc6",
    title: "Market Watch was compressed into a decision terminal",
    detail: "Recovered daily reports now feed weekly digests and a compact 25-mover terminal, replacing a long text wall with a surface for sorting, scanning, and drilling into history.",
    status: "Shipped",
    href: "/market-watch",
    label: "Open Market Watch",
  },
  {
    date: "Nov 2",
    commit: "c9e541b → 16b7a6a",
    title: "The deck-change loop reached testable 100-card diffs",
    detail: "The bridge planner now reserves source-deck copies, the final diff builder validates one- and two-commander products, and synthetic swaps can be run across the archived precon universe before a physical import.",
    status: "Shipped",
    href: "/precon-portfolio",
    label: "Run a deck diff simulation",
  },
  {
    date: "Next",
    commit: "Roadmap ECO-06",
    title: "Finish the scanner-agnostic intake hub",
    detail: "The next high-impact build is a single import preview for ManaBox and other deck/collection exports, with parse errors, duplicate handling, metadata-loss reporting, and exact-printing review before commit.",
    status: "Next build",
    href: "/collection",
    label: "Open collection intake",
  },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
      {children}
    </p>
  );
}

const COMMANDER_IDENTITIES: ReadonlyArray<{ code: string; name: string; group: string }> = [ { code: "W", name: "Mono White", group: "Mono" }, { code: "U", name: "Mono Blue", group: "Mono" }, { code: "B", name: "Mono Black", group: "Mono" }, { code: "R", name: "Mono Red", group: "Mono" }, { code: "G", name: "Mono Green", group: "Mono" }, { code: "WU", name: "Azorius", group: "Guilds" }, { code: "UB", name: "Dimir", group: "Guilds" }, { code: "BR", name: "Rakdos", group: "Guilds" }, { code: "RG", name: "Gruul", group: "Guilds" }, { code: "WG", name: "Selesnya", group: "Guilds" }, { code: "WB", name: "Orzhov", group: "Guilds" }, { code: "UR", name: "Izzet", group: "Guilds" }, { code: "BG", name: "Golgari", group: "Guilds" }, { code: "WR", name: "Boros", group: "Guilds" }, { code: "UG", name: "Simic", group: "Guilds" }, { code: "WUB", name: "Esper", group: "Shards / Wedges" }, { code: "UBR", name: "Grixis", group: "Shards / Wedges" }, { code: "BRG", name: "Jund", group: "Shards / Wedges" }, { code: "WRG", name: "Naya", group: "Shards / Wedges" }, { code: "WUG", name: "Bant", group: "Shards / Wedges" }, { code: "WBG", name: "Abzan", group: "Shards / Wedges" }, { code: "WUR", name: "Jeskai", group: "Shards / Wedges" }, { code: "UBG", name: "Sultai", group: "Shards / Wedges" }, { code: "WBR", name: "Mardu", group: "Shards / Wedges" }, { code: "URG", name: "Temur", group: "Shards / Wedges" }, { code: "WUBR", name: "Yore-Tiller", group: "4-Color" }, { code: "UBRG", name: "Glint-Eye", group: "4-Color" }, { code: "WBRG", name: "Dune-Brood", group: "4-Color" }, { code: "WURG", name: "Ink-Treader", group: "4-Color" }, { code: "WUBG", name: "Witch-Maw", group: "4-Color" }, { code: "WUBRG", name: "5-Color", group: "5-Color" }, { code: "C", name: "Colorless", group: "Colorless" } ]; const WUBRG_ORDER = ["W", "U", "B", "R", "G"] as const; function getDeckIdentityCode(entry: DeckGalleryEntry): string { const letters = new Set<string>(); const raw = entry as unknown as { colorIdentity?: string[]; helm?: { colorIdentity?: string[]; commanders?: Array<{ color_identity?: string[]; colorIdentity?: string[] }> } }; const explicit = [ ...(Array.isArray(raw.colorIdentity) ? raw.colorIdentity : []), ...(Array.isArray(raw.helm?.colorIdentity) ? raw.helm.colorIdentity : []), ...(Array.isArray(raw.helm?.commanders) ? raw.helm.commanders.flatMap((c) => [ ...(Array.isArray(c?.color_identity) ? c.color_identity : []), ...(Array.isArray(c?.colorIdentity) ? c.colorIdentity : []) ]) : []) ]; for (const ch of explicit) { const up = String(ch).toUpperCase(); if (WUBRG_ORDER.includes(up as (typeof WUBRG_ORDER)[number])) letters.add(up); } if (letters.size === 0) { const cards = [...(Array.isArray(entry.main) ? entry.main : []), ...(Array.isArray(entry.sideboard) ? entry.sideboard : [])]; for (const c of cards) { const n = c?.name?.trim(); if (n === "Plains") letters.add("W"); else if (n === "Island") letters.add("U"); else if (n === "Swamp") letters.add("B"); else if (n === "Mountain") letters.add("R"); else if (n === "Forest") letters.add("G"); } } const ordered = WUBRG_ORDER.filter((c) => letters.has(c)).join(""); return ordered || "C"; } export default function Roadmap() {
  const [badges, setBadges] = useState<AchievementBadge[]>(() =>
    readLocalAchievements()
  );
  const [hallOfFame, setHallOfFame] = useState<HallOfFameCard[]>([]);
  const [hallLoading, setHallLoading] = useState(true); const [identityCounts, setIdentityCounts] = useState<Record<string, number>>({}); const [readyToPlayCount, setReadyToPlayCount] = useState(0); const [theorycraftCount, setTheorycraftCount] = useState(0); const [boxSaved, setBoxSaved] = useState<number>(() => { try { const raw = typeof window !== "undefined" ? localStorage.getItem("mtgtracker-box-saved") : null; const n = raw ? Number(raw) : 0; return Number.isFinite(n) && n >= 0 ? n : 0; } catch { return 0; } }); const handleSkipBox = () => { setBoxSaved((prev) => { const next = prev + 140; try { localStorage.setItem("mtgtracker-box-saved", String(next)); } catch { /* ignore */ } return next; }); };
  const [backupJsonInput, setBackupJsonInput] = useState("");
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  const handleExportBackup = () => {
    if (typeof window === "undefined" || !window.localStorage) return;
    const keys: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith("mtgtracker-")) {
        const v = window.localStorage.getItem(k);
        if (v !== null) keys[k] = v;
      }
    }
    const payload = { exportedAt: new Date().toISOString(), keys };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mtgtracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus(`Exported ${Object.keys(keys).length} mtgtracker-* keys to JSON.`);
  };

  const handleRestoreBackup = (rawJson: string) => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      const parsed = JSON.parse(rawJson);
      const source = parsed && typeof parsed === "object" && parsed.keys && typeof parsed.keys === "object" ? parsed.keys : parsed;
      if (!source || typeof source !== "object") {
        setBackupStatus("Invalid backup JSON format.");
        return;
      }
      let restored = 0;
      for (const [k, v] of Object.entries(source)) {
        if (k.startsWith("mtgtracker-") && typeof v === "string") {
          window.localStorage.setItem(k, v);
          restored += 1;
        }
      }
      setBackupStatus(`Restored ${restored} mtgtracker-* keys to localStorage.`);
    } catch {
      setBackupStatus("Could not parse JSON backup. Please check the syntax.");
    }
  };

  const handleUploadBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBackupJsonInput(text);
    handleRestoreBackup(text);
  };
  useEffect(() => {
    setBadges(readLocalAchievements());
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadDeckGallery()
      .then((res) => {
        if (cancelled) return;
        const entries = Array.isArray(res) ? res : res?.entries ?? [];
        const counts = new Map<string, number>();

        for (const entry of entries) {
          const seenInDeck = new Set<string>();
          const mainCards = Array.isArray(entry.main) ? entry.main : [];
          const sideCards = Array.isArray(entry.sideboard)
            ? entry.sideboard
            : [];
          const commanders = Array.isArray(entry.helm?.commanders)
            ? entry.helm.commanders
            : [];

          for (const card of [...mainCards, ...sideCards, ...commanders]) {
            const name = card?.name?.trim();
            if (!name || BASIC_LAND_NAMES.has(name)) continue;
            seenInDeck.add(name);
          }

          for (const name of Array.from(seenInDeck)) {
            counts.set(name, (counts.get(name) ?? 0) + 1);
          }
        }

        const topTen = Array.from(counts.entries())
          .map(([name, deckCount]) => ({ name, deckCount }))
          .sort(
            (a, b) =>
              b.deckCount - a.deckCount || a.name.localeCompare(b.name)
          )
          .slice(0, 10);

        setHallOfFame(topTen); const idCounts: Record<string, number> = {}; let readyCount = 0; let wipCount = 0; for (const entry of entries) { const code = getDeckIdentityCode(entry); idCounts[code] = (idCounts[code] ?? 0) + 1; if (isDeckGalleryWip(entry)) wipCount += 1; else readyCount += 1; } setIdentityCounts(idCounts); setReadyToPlayCount(readyCount); setTheorycraftCount(wipCount);
      })
      .catch(() => {
        if (!cancelled) setHallOfFame([]);
      })
      .finally(() => {
        if (!cancelled) setHallLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const unlockedCount = badges.filter((badge) => badge.unlocked).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-12">
          <SectionLabel>
            Product roadmap · build history through December 16, 2026
          </SectionLabel>
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_310px] lg:items-end">
            <div>
              <h1 className="max-w-4xl text-3xl font-black leading-tight tracking-tight sm:text-6xl">
                Your collection, your choice to sync.
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground sm:mt-5 sm:text-lg">
                A transparent snapshot of what is live, how private data is
                handled, what has only been tested in staging, and what could
                come next.
              </p>
            </div>
            <div className="border-2 border-amber-500/70 bg-amber-500/5 p-3 sm:p-4">
              <p className="font-mono text-xs font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">
                Status boundary
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Production source commit:{" "}
                <code className="break-all font-mono text-foreground">
                  {productionCommitSha ||
                    "provided by the Vercel production build"}
                </code>
                . My Shelf is live: private inventory snapshots/imports, inventory counts and deck ownership/coverage, changed-CSV replacement confirmation, duplicate-name/count-only sharing, and two-party trade approval/completion. Site OAuth and Supabase inventory sign-in are separate; true single sign-on and intended-account verification/linking remain outstanding, so those accounts are not active for sharing. This roadmap shows feature status only; it does not expose scans, scan-derived holdings, or personal account details.
              </p>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap gap-2 font-mono text-[10px] font-black uppercase tracking-wider">
            <span className="inline-flex items-center gap-2 border border-emerald-600/50 bg-emerald-600/5 px-3 py-2 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Live in production
            </span>
            <span className="inline-flex items-center gap-2 border border-amber-600/50 bg-amber-600/5 px-3 py-2 text-amber-700 dark:text-amber-400">
              <HardDrive className="h-3.5 w-3.5" /> Private data boundary
            </span>
            <span className="inline-flex items-center gap-2 border border-sky-600/50 bg-sky-600/5 px-3 py-2 text-sky-700 dark:text-sky-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Staging validation
            </span>
            <span className="inline-flex items-center gap-2 border border-border bg-background px-3 py-2 text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" /> Planned ideas
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:space-y-10 sm:px-8 sm:py-10">
        <section aria-labelledby="progress-heading" className="border-2 border-border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <SectionLabel>Progress snapshot · source of truth</SectionLabel>
              <h2 id="progress-heading" className="mt-1 text-2xl font-black">What is live, next, and still being designed</h2>
            </div>
            <Link href="#implemented-heading" className="inline-flex items-center gap-2 border border-primary px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground">Browse shipped work <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          <div className="mt-5 grid gap-px border border-border bg-border sm:grid-cols-3">
            <div className="bg-background p-4"><p className="font-mono text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Shipped surfaces</p><p className="mt-1 text-3xl font-black">{shippedItems.length}</p><p className="mt-1 text-xs text-muted-foreground">Available in production</p></div>
            <div className="bg-background p-4"><p className="font-mono text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">Next proposals</p><p className="mt-1 text-3xl font-black">{plannedItems.length}</p><p className="mt-1 text-xs text-muted-foreground">Not promised or silently active</p></div>
            <div className="bg-background p-4"><p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Ecosystem queue</p><p className="mt-1 text-3xl font-black">{ecosystemBuildQueue.length}</p><p className="mt-1 text-xs text-muted-foreground">Tracked ownership-layer items</p></div>
          </div>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">The footer is intentionally quiet now. This page is where progress, implementation boundaries, history, privacy notes, and future work belong.</p>
        </section>

        <section aria-labelledby="timeline-heading" className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <GitBranch className="h-5 w-5 text-primary" />
            <div>
              <SectionLabel>History · GitHub-backed milestones</SectionLabel>
              <h2 id="timeline-heading" className="mt-1 text-2xl font-black sm:text-3xl">How the tracker got here</h2>
            </div>
          </div>
          <p className="mb-6 max-w-4xl text-sm leading-6 text-muted-foreground">This is the working history behind the current product—not a list of disconnected ideas. Each milestone points to the live surface or article that explains what changed, while the final entry turns the next unfinished roadmap item into a concrete action.</p>
          <div className="relative space-y-4 border-l-2 border-primary/25 pl-5 sm:pl-7">
            {buildTimeline.map(item => <article key={`${item.date}-${item.title}`} className="relative border border-border bg-card p-4 sm:p-5"><span className="absolute -left-[29px] top-5 h-3 w-3 border-2 border-primary bg-background sm:-left-[37px]" aria-hidden="true" /><div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-black uppercase tracking-widest"><span className="text-primary">{item.date}</span><span className="text-muted-foreground">{item.commit}</span><span className={`border px-2 py-1 ${item.status === 'Shipped' ? 'border-emerald-600/40 bg-emerald-600/5 text-emerald-700' : 'border-amber-600/40 bg-amber-600/5 text-amber-700'}`}>{item.status}</span></div><h3 className="mt-3 text-lg font-black sm:text-xl">{item.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.detail}</p><Link href={item.href} className="mt-4 inline-flex items-center gap-2 border border-primary px-3 py-2 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">{item.label} <ArrowRight className="h-3.5 w-3.5" /></Link></article>)}
          </div>
        </section>

        <section aria-labelledby="achievements-heading" className="border-2 border-border bg-card p-4 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-primary" />
            <div>
              <SectionLabel>Achievements &amp; Major Features Backlog</SectionLabel>
              <h2 id="achievements-heading" className="mt-1 text-2xl font-black sm:text-3xl">Major Features &amp; Achievements Timeline</h2>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {majorFeaturesTimeline.map((feature, index) => (
              <article key={feature.title} className="border border-border bg-background p-4">
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Milestone {String(index + 1).padStart(2, "0")} · Shipped</p>
                <h3 className="mt-2 text-base font-black">{feature.title}</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {feature.links.map(link => (
                    <Link key={link.href + link.label} href={link.href} className="inline-flex items-center gap-1.5 border border-primary px-3 py-1.5 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">
                      {link.label} <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="local-badges-heading" className="border-2 border-primary/40 bg-card p-4 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="h-5 w-5 text-primary" />
              <div>
                <SectionLabel>Local Workbench · Browser Progress</SectionLabel>
                <h2 id="local-badges-heading" className="mt-1 text-2xl font-black sm:text-3xl">
                  Unlockable Local Achievement Badges
                </h2>
              </div>
            </div>
            <div className="border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary">
              {unlockedCount} / {badges.length} Unlocked
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {badges.map((badge) => (
              <article
                key={badge.id}
                className={`border p-4 transition-colors ${
                  badge.unlocked
                    ? "border-emerald-600/50 bg-emerald-600/5"
                    : "border-border bg-background/60 opacity-80"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-widest ${
                      badge.unlocked
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {badge.unlocked ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Unlocked
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" /> Locked
                      </>
                    )}
                  </span>
                  <code className="font-mono text-[10px] text-muted-foreground">
                    {badge.storageHint}
                  </code>
                </div>
                <h3 className="mt-2 text-base font-black">{badge.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {badge.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="hall-of-fame-heading" className="border-2 border-border bg-card p-4 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <Trophy className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <div>
              <SectionLabel>Deck Archive · Cross-Site Intelligence</SectionLabel>
              <h2 id="hall-of-fame-heading" className="mt-1 text-2xl font-black sm:text-3xl">
                Hall of Fame: Top 10 Most-Used Cards
              </h2>
            </div>
          </div>
          <p className="mb-5 max-w-3xl text-sm leading-6 text-muted-foreground">
            Most frequently included non-basic cards across the Deck Archive (excluding Plains, Island, Swamp, Mountain, Forest, and Wastes).
          </p>
          {hallLoading ? (
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Calculating Deck Archive Hall of Fame...
            </p>
          ) : hallOfFame.length === 0 ? (
            <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Deck Archive card counts are currently unavailable.
            </p>
          ) : (
            <ol className="grid gap-3 sm:grid-cols-2">
              {hallOfFame.map((card, index) => (
                <li
                  key={card.name}
                  className="flex items-center justify-between gap-3 border border-border bg-background p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-mono text-sm font-black text-primary">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                    <Link
                      href={`/card/${encodeURIComponent(card.name)}`}
                      className="truncate text-sm font-bold text-foreground underline-offset-4 hover:text-primary hover:underline"
                    >
                      {card.name}
                    </Link>
                  </div>
                  <span className="shrink-0 border border-border bg-card px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    {card.deckCount} {card.deckCount === 1 ? "deck" : "decks"}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="color-pie-heading" className="border-2 border-border bg-card p-4 sm:p-8">  <div className="mb-5">    <SectionLabel>Deck Archive · 32-Identity Coverage</SectionLabel>    <h2 id="color-pie-heading" className="mt-1 text-2xl font-black sm:text-3xl">32-Identity Color Pie &amp; Guild Coverage Map</h2>    <p className="mt-2 text-sm text-muted-foreground">Commander color identity coverage across 5 Mono, 10 Guilds, 10 Shards/Wedges, 5 4-Color, 5-Color, and Colorless using colorblind-safe WUBRG letter codes.</p>  </div>  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">    {COMMANDER_IDENTITIES.map((id) => {      const count = identityCounts[id.code] ?? 0;      const body = (        <div className={`flex flex-col justify-between border p-2.5 transition-colors ${count > 0 ? "border-primary bg-primary/10 hover:bg-primary/20" : "border-border bg-background opacity-70"}`}>          <div className="flex items-center justify-between gap-1">            <span className="font-mono text-xs font-black tracking-wider text-foreground">{id.code}</span>            <span className="border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-bold">{count}</span>          </div>          <div className="mt-1 truncate text-[11px] font-semibold text-foreground">{id.name}</div>          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{id.group}</div>        </div>      );      return count > 0 ? <Link key={id.code} href="/deck-gallery" aria-label={`${id.name} (${id.code}): ${count} decks`}>{body}</Link> : <div key={id.code}>{body}</div>;    })}  </div></section><div className="grid gap-6 lg:grid-cols-2">  <section aria-labelledby="persona-heading" className="border-2 border-border bg-card p-4 sm:p-6">    <SectionLabel>Deck Builder Persona Card</SectionLabel>    <h2 id="persona-heading" className="mt-1 text-xl font-black">Top Guild &amp; Color Tendencies</h2>    <div className="mt-4 space-y-3 text-sm">      <div>        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Top Identities</div>        <div className="mt-1.5 flex flex-wrap gap-2">          {COMMANDER_IDENTITIES.filter((i) => (identityCounts[i.code] ?? 0) > 0).sort((a, b) => (identityCounts[b.code] ?? 0) - (identityCounts[a.code] ?? 0)).slice(0, 4).map((i) => (            <span key={i.code} className="border border-primary/50 bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold">{i.code} · {i.name} ({identityCounts[i.code]})</span>          ))}          {Object.keys(identityCounts).length === 0 && <span className="text-xs text-muted-foreground">Loading deck tendencies...</span>}        </div>      </div>      <div className="border-t border-border pt-3">        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Ready-to-Play vs. Theorycraft Ratio</div>        <div className="mt-1 flex items-baseline gap-3 font-mono text-sm font-black">          <span className="text-emerald-600 dark:text-emerald-400">{readyToPlayCount} Ready to Play</span>          <span className="text-muted-foreground">/</span>          <span className="text-amber-600 dark:text-amber-400">{theorycraftCount} Theorycraft</span>        </div>      </div>    </div>  </section>  <section aria-labelledby="skip-box-heading" className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-6">    <SectionLabel>Singles Discipline</SectionLabel>    <h2 id="skip-box-heading" className="mt-1 text-xl font-black">&ldquo;Skip the Box&rdquo; Singles Savings Tracker</h2>    <p className="mt-1 text-xs text-muted-foreground">Reinforce buying targeted singles over sealed booster boxes.</p>    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border border-border bg-card p-4">      <div>        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Saved</div>        <div className="font-mono text-2xl font-black text-primary">${boxSaved.toLocaleString()}</div>      </div>      <button type="button" onClick={handleSkipBox} className="border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground transition-opacity hover:opacity-90">+ Skip a $140 Box</button>    </div>  </section></div><section aria-labelledby="implemented-heading">
          <div className="mb-4 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div>
              <SectionLabel>Shipped · current production</SectionLabel>
              <h2 id="implemented-heading" className="mt-1 text-2xl font-black">
                Implemented checklist
              </h2>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {shippedItems.map(item => (
              <article
                key={item.title}
                className="border-2 border-border bg-card p-4 sm:p-5"
              >
                <h3 className="text-lg font-black">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {item.detail}
                </p>
                {"href" in item && item.href && "label" in item && item.label && (
                  <Link
                    href={item.href}
                    className="mt-4 inline-flex items-center gap-2 border border-primary px-3 py-2 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    {item.label} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </article>
            ))}
          </div>
          <p className="mt-4 border-l-2 border-amber-500 bg-amber-500/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
            Public market and roadmap files contain no user inventory, raw scans,
            scan-derived holdings, personal account details, order/proxy queues,
            BYOK keys, or workspace records. My Shelf's private inventory and
            the browser-local workspace backup are separate flows.
          </p>
        </section>

        <section
          className="grid gap-6 lg:grid-cols-2"
          aria-label="Privacy boundary and staging status"
        >
          <article className="border-2 border-amber-600/50 bg-amber-600/5 p-4 sm:p-7">
            <div className="flex items-center gap-3">
              <HardDrive className="h-5 w-5 text-amber-700 dark:text-amber-400" />
              <div>
                <SectionLabel>Production privacy boundary</SectionLabel>
                <h2 className="mt-1 text-2xl font-black">
                  Private data stays out of public bundles
                </h2>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The public site publishes shared card/product reference data and
              source-dated research—not private inventory or personal workspace
              records. My Shelf is account-gated; only duplicate names and counts
              are shared in the pod view.
            </p>
            <ul className="mt-4 space-y-3">
              {privateDataBoundaryItems.map(item => (
                <li key={item} className="flex gap-3 text-sm leading-6">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              Browser storage is not encrypted and can be removed by browser
              cleanup. A backup file can contain personal inventory details, so
              keep it private.
            </p>
          </article>

          <article className="border-2 border-sky-600/50 bg-sky-600/5 p-4 sm:p-7">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-sky-700 dark:text-sky-400" />
              <div>
                <SectionLabel>Production schema · staging checks remain separate</SectionLabel>
                <h2 className="mt-1 text-2xl font-black">
                  Cloud ownership checks
                </h2>
              </div>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              The private-inventory and safe pod-sharing migrations are applied
              to the primary Supabase project. Separate staging checks use a
              synthetic four-table collections/decks fixture; the reported 38
              isolation checks are not proof of production capacity or intended
              account linking.
            </p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-muted-foreground">
              <li className="flex gap-3">
                <LockKeyhole className="mt-1 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                <span>
                  Staging ownership policies are tested against cross-user
                  access; they do not establish true single sign-on or verify
                  intended shared-member accounts.
                </span>
              </li>
              <li className="flex gap-3">
                <Database className="mt-1 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                <span>
                  Staging remains separate and synthetic. No real user records
                  or collection contents were copied there.
                </span>
              </li>
              <li className="flex gap-3">
                <Cloud className="mt-1 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-400" />
                <span>
                  The organization is on Supabase Free; staging validation does
                  not establish production capacity or long-term cost.
                </span>
              </li>
            </ul>
          </article>
        </section>

        <section
          className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-8"
          aria-labelledby="csv-heading"
        >
          <div className="flex items-start gap-4">
            <FileSpreadsheet className="mt-1 h-6 w-6 shrink-0 text-primary" />
            <div className="min-w-0">
              <SectionLabel>Answer · CSVs and data size</SectionLabel>
              <h2
                id="csv-heading"
                className="mt-2 text-2xl font-black sm:text-3xl"
              >
                Yes, it is feasible—and a card list is not inherently too much
                data.
              </h2>
              <p className="mt-4 max-w-5xl text-sm leading-7 text-muted-foreground sm:text-base">
                The right design is to read the CSV, show a preview, normalize
                card identity and quantity, then save structured card rows. Keep
                the original CSV on the user’s device and discard the parsed
                file buffer; it usually adds no value to retain a second copy.
                Other exporters can be added as separate import adapters because
                their column names and printing identifiers differ.
              </p>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                <div className="border border-border bg-background p-4">
                  <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                    Today
                  </p>
                  <p className="mt-2 text-sm leading-6">
                    The legacy collection and personal mover watchlist use
                    browser <code>localStorage</code>, which has
                    browser-dependent quotas. My Shelf snapshots use a separate
                    authenticated inventory flow.
                  </p>
                </div>
                <div className="border border-border bg-background p-4">
                  <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                    Scale up
                  </p>
                  <p className="mt-2 text-sm leading-6">
                    For larger collections, use IndexedDB locally and store one
                    normalized row per printing/condition grouping. Test quota
                    behavior with real exports before publishing a size limit.
                  </p>
                </div>
                <div className="border border-border bg-background p-4">
                  <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                    If broader workspace sync is added
                  </p>
                  <p className="mt-2 text-sm leading-6">
                    Sync selected structured rows only after an explicit opt-in.
                    Avoid raw CSV archives, card images, or duplicate price data
                    in each user’s collection.
                  </p>
                </div>
              </div>
              <p className="mt-4 text-xs leading-5 text-muted-foreground">
                Practical answer: typical collections are manageable when
                modeled as compact card records, but browser quota and the
                Supabase plan must be measured—not assumed. Local-first
                collection and mover tools remain browser-based. My Shelf
                separately offers authenticated private-inventory snapshots;
                true single sign-on and account-wide continuous workspace sync
                are not offered. Manual localStorage backup remains optional
                and user-triggered.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="planned-heading">
          <div className="mb-4 flex items-center gap-3">
            <CircleDashed className="h-5 w-5 text-muted-foreground" />
            <div>
              <SectionLabel>Not implemented · proposals</SectionLabel>
              <h2 id="planned-heading" className="mt-1 text-2xl font-black">
                Future checklist
              </h2>
            </div>
          </div>
          <div className="space-y-3">
            {plannedItems.map((item, index) => (
              <article
                key={item.title}
                className="grid gap-3 border-2 border-border bg-card p-4 sm:grid-cols-[54px_minmax(0,1fr)] sm:items-start sm:p-6"
              >
                <div className="font-mono text-xl font-black text-primary">
                  0{index + 1}
                </div>
                <div>
                  <h3 className="text-lg font-black">{item.title}</h3>
                  <p className="mt-2 max-w-5xl text-sm leading-6 text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="ecosystem-build-heading" className="border-2 border-primary/40 bg-primary/5 p-4 sm:p-8">
          <div className="mb-4 flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-primary" />
            <div>
              <SectionLabel>New build queue · ecosystem expansion</SectionLabel>
              <h2 id="ecosystem-build-heading" className="mt-1 text-2xl font-black">The twelve-part ownership layer</h2>
            </div>
          </div>
          <p className="mb-5 max-w-4xl text-sm leading-6 text-muted-foreground">These are now the tracked build items for the broader ecosystem program. The first vertical slice—ownership graph, printing review queue, upgrade ledger, and transfer optimizer foundation—is in progress; later slices will land behind the same local-first privacy boundary.</p>
          <div className="grid gap-3 md:grid-cols-2">
            {ecosystemBuildQueue.map((item, index) => <article key={item.title} className="border border-border bg-card p-4"><p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">ECO-{String(index + 1).padStart(2, '0')}</p><h3 className="mt-2 font-black">{item.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{item.detail}</p></article>)}
          </div>
        </section>

        <section
          className="border-2 border-border bg-card p-4 sm:p-8"
          aria-labelledby="community-heading"
        >
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-primary" />
            <SectionLabel>Community watchlist · design idea</SectionLabel>
          </div>
          <h2
            id="community-heading"
            className="mt-2 text-2xl font-black sm:text-3xl"
          >
            Shared signal, not shared personal lists.
          </h2>
          <p className="mt-3 max-w-4xl text-sm leading-7 text-muted-foreground">
            A community view is possible as a separate opt-in. The safe version
            would count distinct opted-in users watching a card, publish only
            aggregate counts/trends, rate-limit changes, and suppress very small
            counts. Names, account IDs, collection ownership, and each person’s
            private watchlist would never appear in the public view. It should
            be clearly labeled as community attention—not a price forecast or
            buying recommendation.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/movers"
              className="inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90"
            >
              Open personal watchlist <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/collection"
              className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
            >
              Collection tools <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section aria-labelledby="local-backup-heading" className="border-2 border-primary/40 bg-card p-4 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <SectionLabel>Local-first safety · mtgtracker-* keys</SectionLabel>
              <h2 id="local-backup-heading" className="mt-1 text-2xl font-black">
                1-Click Export / Import localStorage Backup JSON
              </h2>
            </div>
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex min-h-10 items-center gap-2 border-2 border-primary bg-primary px-4 py-2 font-mono text-xs font-black uppercase text-primary-foreground hover:opacity-90"
            >
              <Download className="h-4 w-4" /> Export Backup (.json)
            </button>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Export all <code>mtgtracker-*</code> workspace keys (pull sheets, box-saved tracker, watchlist, achievements, and notes) to a portable JSON file, or restore from a saved backup below.
          </p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="border border-border bg-background p-4">
              <label htmlFor="backup-file-upload" className="block font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                Upload .json Backup File
              </label>
              <input
                id="backup-file-upload"
                type="file"
                accept=".json,application/json"
                onChange={handleUploadBackupFile}
                className="mt-2 block w-full text-xs file:mr-3 file:border file:border-primary/40 file:bg-primary/10 file:px-3 file:py-1.5 file:font-mono file:text-[10px] file:font-black file:uppercase file:text-primary"
              />
            </div>
            <div className="border border-border bg-background p-4">
              <label htmlFor="backup-json-paste" className="block font-mono text-[10px] font-black uppercase tracking-widest text-primary">
                Or Paste Backup JSON
              </label>
              <textarea
                id="backup-json-paste"
                rows={3}
                value={backupJsonInput}
                onChange={(e) => setBackupJsonInput(e.target.value)}
                placeholder='{"keys": {"mtgtracker-box-saved": "140"}}'
                className="mt-2 w-full border border-border bg-card p-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => handleRestoreBackup(backupJsonInput)}
                className="mt-2 inline-flex items-center gap-1.5 border border-primary/50 bg-primary/10 px-3 py-1.5 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground"
              >
                <Upload className="h-3.5 w-3.5" /> Restore from JSON
              </button>
            </div>
          </div>
          {backupStatus && (
            <p aria-live="polite" className="mt-3 font-mono text-xs font-bold text-primary">
              {backupStatus}
            </p>
          )}
        </section>
        <footer className="border-t border-border pt-5 text-xs leading-5 text-muted-foreground">
          Roadmap status is a snapshot, not a delivery promise. Current
          production functionality is separated from private-data handling,
          synthetic staging validation, and future proposals. My Shelf is live,
          while site OAuth and Supabase inventory sign-in remain separate and
          intended-account linking/true single sign-on are pending. This page
          shows feature-level status only; private scans, holdings, and personal
          account details are not shown.
        </footer>
      </main>
    </div>
  );
}
