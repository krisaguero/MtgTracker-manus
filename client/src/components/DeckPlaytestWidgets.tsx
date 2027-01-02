import React, { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Dices,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Shuffle,
  X,
} from "lucide-react";
import { CardImageZoom } from "@/components/CardImageZoom";
import { getDeckGalleryCardImageUri } from "@/lib/deckGalleryImageUris";
import { getMarketCardImageUrls } from "@/lib/marketCardArtLookup";
import preconColorIdentityData from "@/data/preconColorIdentities.json";
import { awardAchievement, appendRefParam } from "@/lib/achievementEngine";

export type PlaytestCardInput = {
  name: string;
  quantity: number;
  category?: string;
  typeLine?: string;
  cmc?: number;
};

const LAND_EXACT = new Set([
  "plains",
  "island",
  "swamp",
  "mountain",
  "forest",
  "wastes",
  "snow-covered plains",
  "snow-covered island",
  "snow-covered swamp",
  "snow-covered mountain",
  "snow-covered forest",
  "command tower",
  "exotic orchard",
  "path of ancestry",
  "evolving wilds",
  "terramorphic expanse",
  "reliquary tower",
  "bojuka bog",
  "rogue's passage",
  "myriad landscape",
  "city of brass",
  "mana confluence",
  "reflecting pool",
  "gemstone mine",
  "ancient tomb",
  "strip mine",
  "wasteland",
  "rishadan port",
  "mishra's factory",
  "treetop village",
  "faerie conclave",
  "ghitu encampment",
  "forbidding watchtower",
  "spawning pool",
  "karplusan forest",
  "shivan reef",
  "yavimaya coast",
  "llanowar wastes",
  "caves of koilos",
  "adarkar wastes",
  "brushland",
  "underground river",
  "sulfurous springs",
  "battlefield forge",
  "fabled passage",
  "prismatic vista",
  "cavern of souls",
  "mutavault",
  "dryad arbor",
  "gaea's cradle",
  "tolarian academy",
  "serra's sanctum",
  "nykthos, shrine to nyx",
  "cabal coffers",
  "maze of ith",
  "pendelhaven",
  "horizon canopy",
  "unclaimed territory",
  "secluded courtyard",
  "haven of the spirit dragon",
  "opal palace",
  "temple of the false god",
  "ash barrens",
  "krosan verge",
  "bant panorama",
  "esper panorama",
  "grixis panorama",
  "jund panorama",
  "naya panorama",
  "seaside citadel",
  "jungle shrine",
  "savage lands",
  "crumbling necropolis",
  "opulent palace",
  "frontier bivouac",
  "sandsteppe citadel",
  "mystic monastery",
  "nomad outpost",
  "arcane sanctum",
  "wooded foothills",
  "windswept heath",
  "flooded strand",
  "polluted delta",
  "bloodstained mire",
  "arid mesa",
  "marsh flats",
  "scalding tarn",
  "verdant catacombs",
  "misty rainforest",
  "hallowed fountain",
  "watery grave",
  "blood crypt",
  "stomping ground",
  "temple garden",
  "godless shrine",
  "steam vents",
  "overgrown tomb",
  "sacred foundry",
  "breeding pool",
  "tundra",
  "underground sea",
  "badlands",
  "taiga",
  "savannah",
  "scrubland",
  "volcanic island",
  "bayou",
  "plateau",
  "tropical island",
  "cinder glade",
  "dragonskull summit",
  "hinterland harbor",
  "rootbound crag",
  "smoldering marsh",
  // Additional Turtle Power lands confirmed as Land by the local Scryfall
  // Oracle snapshot at /data/precon-oracle/tmc.json.
  "big apple, 3 a.m.",
  "escape tunnel",
  "grand coliseum",
  "hidden hideout",
  "rain-slicked copse",
  "sodden verdure",
  "spire garden",
  "sunken hollow",
  "turtle lair",
  "undergrowth stadium",
  "vernal fen",
  "vibrant cityscape",
]);

const LAND_SUBSTRINGS = [
  "temple of ",
  "guildgate",
  "thriving ",
  "bridge",
  "campus",
  "triome",
  "aqueduct",
  "chancery",
  "rot farm",
  "gruul turf",
  "boilerworks",
  "carnarium",
  "garrison",
  "growth chamber",
  "sanctuary",
  "basilica",
  "urza's ",
  "blighted ",
  "barren moor",
  "forgotten cave",
  "lonely sandbar",
  "secluded steppe",
  "tranquil thicket",
];

export function isLandCard(name: string, meta?: PlaytestCardInput): boolean {
  const cat = (meta?.category ?? "").toLowerCase();
  const typeLine = (meta?.typeLine ?? "").toLowerCase();
  if (cat.includes("land") || typeLine.includes("land")) return true;
  const lower = name.trim().toLowerCase();
  if (LAND_EXACT.has(lower)) return true;
  return LAND_SUBSTRINGS.some((sub) => lower.includes(sub));
}

function isEarlyPlayCard(name: string, meta?: PlaytestCardInput): boolean {
  if (isLandCard(name, meta)) return false;
  return typeof meta?.cmc === "number" && Number.isFinite(meta.cmc) && meta.cmc <= 2;
}

export type ManaSpeedometer = {
  lands: number;
  spells: number;
  lowCmcSpells: number | null;
  landPct: number;
  lowCmcPct: number | null;
  tempoLabel: string | null;
  cmcPending: boolean;
};

export function calculateManaSpeedometer(
  cards: PlaytestCardInput[]
): ManaSpeedometer {
  let lands = 0;
  let spells = 0;
  let lowCmcSpells = 0;
  let cmcPending = false;
  for (const card of cards) {
    const quantity = Math.max(0, Math.floor(card.quantity || 0));
    if (quantity === 0) continue;
    if (isLandCard(card.name, card)) {
      lands += quantity;
      continue;
    }
    spells += quantity;
    if (typeof card.cmc === "number" && Number.isFinite(card.cmc)) {
      if (card.cmc <= 2) lowCmcSpells += quantity;
    } else {
      cmcPending = true;
    }
  }
  const landPct = lands + spells > 0 ? Math.round((lands / (lands + spells)) * 100) : 0;
  const lowCmcPct = !cmcPending && spells > 0 ? Math.round((lowCmcSpells / spells) * 100) : null;
  const tempoLabel = lowCmcPct === null
    ? null
    : lowCmcPct >= 45
      ? "Turbo"
      : lowCmcPct >= 25
        ? "Balanced"
        : "Top-Heavy";
  return {
    lands,
    spells,
    lowCmcSpells: cmcPending ? null : lowCmcSpells,
    landPct,
    lowCmcPct,
    tempoLabel,
    cmcPending,
  };
}

const COLOR_ORDER = ["W", "U", "B", "R", "G"] as const;
const COLOR_NAME_TO_CODE: Record<string, string> = {
  white: "W",
  blue: "U",
  black: "B",
  red: "R",
  green: "G",
};

function colorCodeSet(value: string | string[] | undefined): string[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  const found = new Set<string>();
  for (const raw of values) {
    const normalized = raw.trim().toUpperCase();
    if (!normalized) continue;
    if (COLOR_ORDER.every((color) => /^[WUBRG]+$/.test(normalized))) {
      for (const color of normalized) found.add(color);
      continue;
    }
    for (const token of normalized.split(/[^A-Z]+/).filter(Boolean)) {
      const color = COLOR_ORDER.includes(token as (typeof COLOR_ORDER)[number])
        ? token
        : COLOR_NAME_TO_CODE[token.toLowerCase()];
      if (color) found.add(color);
    }
  }
  return COLOR_ORDER.filter((color) => found.has(color));
}

export function resolveDeckColorDisplay(
  colors: string | string[] | undefined,
  commander?: string,
  deckTitle?: string
): string {
  const explicitColors = colorCodeSet(colors);
  if (explicitColors.length > 0) return explicitColors.join("");

  const normalize = (value: string | undefined) =>
    (value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const normalizedCommander = normalize(commander);
  const normalizedTitle = normalize(deckTitle);
  const records = Object.values(preconColorIdentityData.records);
  const identity = records.find((record) => {
    const commanderMatch = record.commanderNames.some(
      (name) => normalize(name) === normalizedCommander
    );
    const titleMatch = normalize(record.deckName) === normalizedTitle;
    return (normalizedCommander && commanderMatch) || (normalizedTitle && titleMatch);
  });
  const fallbackColors = identity ? colorCodeSet(identity.colorIdentity) : [];
  return fallbackColors.length > 0 ? fallbackColors.join("") : "Color identity pending";
}

function shuffleDeck(deck: string[]): string[] {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function toDeckSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "deck"
  );
}

function readStorage(key: string): string {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) || "" : "";
  } catch {
    return "";
  }
}

function writeStorage(key: string, value: string): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage errors
  }
}

export function DeckPlaytestWidgets({
  deckTitle,
  cards,
  makesItHumCount,
  deckSlug,
  commander,
  colors,
  format,
}: {
  deckTitle: string;
  cards: PlaytestCardInput[];
  makesItHumCount?: number;
  deckSlug?: string;
  commander?: string;
  colors?: string | string[];
  format?: string;
}) {
  const cardMetaMap = useMemo(() => {
    const map = new Map<string, PlaytestCardInput>();
    for (const c of cards) {
      map.set(c.name.trim().toLowerCase(), c);
    }
    return map;
  }, [cards]);

  const flatCards = useMemo(() => {
    const list: string[] = [];
    for (const card of cards) {
      const qty = Math.max(0, Math.floor(card.quantity || 0));
      for (let i = 0; i < qty; i++) {
        list.push(card.name);
      }
    }
    return list;
  }, [cards]);

  const slug = useMemo(
    () => toDeckSlug(deckSlug || deckTitle),
    [deckSlug, deckTitle]
  );

  // Goldfish Curve Simulator state
  const [hand, setHand] = useState<string[]>([]);
  const [library, setLibrary] = useState<string[]>([]);
  const [drawnCards, setDrawnCards] = useState<Array<{ turn: number; name: string }>>([]);
  const [turn, setTurn] = useState<number>(0);
  const [mulligans, setMulligans] = useState<number>(0);
const [handViewMode, setHandViewMode] = useState<"images" | "text">("images");
const [resolvedCardImages, setResolvedCardImages] = useState<Record<string, string>>({});
  useEffect(() => {
const names = Array.from(new Set([...hand, ...drawnCards.map((d) => d.name)])).filter(Boolean);
const missing = names.filter((name) => {
const key = name.trim().toLowerCase();
return !resolvedCardImages[key] && !getDeckGalleryCardImageUri(name, "normal");
});
if (missing.length === 0) return;
let cancelled = false;
void Promise.all(
missing.map(async (name) => {
const urls = await getMarketCardImageUrls(name);
const normalUrl = urls?.normal || urls?.small;
return normalUrl ? ([name.trim().toLowerCase(), normalUrl] as const) : null;
})
).then((entries) => {
if (cancelled) return;
const updates: Record<string, string> = {};
for (const entry of entries) {
if (entry) updates[entry[0]] = entry[1];
}
if (Object.keys(updates).length > 0) {
setResolvedCardImages((prev) => ({ ...prev, ...updates }));
}
});
return () => { cancelled = true; };
}, [hand, drawnCards, resolvedCardImages]);

const getCardImageProps = (name: string) => {
const key = name.trim().toLowerCase();
const gallerySrc = getDeckGalleryCardImageUri(name, "normal");
const lookupSrc = resolvedCardImages[key];
const fallbackSrc = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name.trim())}&format=image&version=normal`;
return { src: gallerySrc || lookupSrc || fallbackSrc, fallbackSrc };
};

  // Tabletop Companion state
  const [companionOpen, setCompanionOpen] = useState<boolean>(false);
  const [life, setLife] = useState<number>(40);
  const [cmdDamage, setCmdDamage] = useState<number>(0);
  const [cmdTax, setCmdTax] = useState<number>(0);
  const [d20Result, setD20Result] = useState<number | null>(null);
  const [coinResult, setCoinResult] = useState<"Heads" | "Tails" | null>(null);

  // Deck Surgery & Local Tools state
  const lentKey = `mtgtracker-lent-${slug}`;
  const notesKey = `mtgtracker-notes-${slug}`;
  const [lentTo, setLentTo] = useState<string>(() => readStorage(lentKey));
  const [sandboxNotes, setSandboxNotes] = useState<string>(() => readStorage(notesKey));
  const [copiedPitch, setCopiedPitch] = useState<boolean>(false);
  const [copiedPlaintext, setCopiedPlaintext] = useState<boolean>(false);

  useEffect(() => {
    setLentTo(readStorage(lentKey));
  }, [lentKey]);

  useEffect(() => {
    setSandboxNotes(readStorage(notesKey));
  }, [notesKey]);

  const totalCount = flatCards.length;

  const manaSpeedometer = useMemo(
    () => calculateManaSpeedometer(cards),
    [cards]
  );
  const colorDisplay = useMemo(
    () => resolveDeckColorDisplay(colors, commander, deckTitle),
    [colors, commander, deckTitle]
  );

  const mulliganCoach = useMemo(() => {
    if (hand.length === 0) return null;
    let landsInHand = 0;
    let earlyPlaysInHand = 0;
    let spellsInHand = 0;
    for (const name of hand) {
      const meta = cardMetaMap.get(name.trim().toLowerCase());
      if (isLandCard(name, meta)) {
        landsInHand += 1;
      } else {
        spellsInHand += 1;
        if (isEarlyPlayCard(name, meta)) {
          earlyPlaysInHand += 1;
        }
      }
    }
    if (landsInHand === 0 || landsInHand >= 6) {
      return {
        rating: "Ship It" as const,
        reason: landsInHand === 0 ? "0 lands" : `${landsInHand} lands`,
        landsInHand,
        spellsInHand,
        earlyPlaysInHand,
        className:
          "border-rose-600/50 bg-rose-500/10 text-rose-700 dark:text-rose-300",
      };
    }
    if (landsInHand === 1 || landsInHand === 5) {
      return {
        rating: "Borderline" as const,
        reason: `${landsInHand} land${landsInHand === 1 ? "" : "s"}`,
        landsInHand,
        spellsInHand,
        earlyPlaysInHand,
        className:
          "border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300",
      };
    }
    const hasEarlyPlays = earlyPlaysInHand > 0 || spellsInHand >= 2;
    if (hasEarlyPlays) {
      return {
        rating: "Snap Keep" as const,
        reason: `${landsInHand}L / ${spellsInHand}S${earlyPlaysInHand > 0 ? ` · ${earlyPlaysInHand} early` : ""}`,
        landsInHand,
        spellsInHand,
        earlyPlaysInHand,
        className:
          "border-emerald-600/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      };
    }
    return {
      rating: "Borderline" as const,
      reason: `${landsInHand}L · slow start`,
      landsInHand,
      spellsInHand,
      earlyPlaysInHand,
      className:
        "border-amber-600/50 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    };
  }, [hand, cardMetaMap]);

  const validatorBadge = useMemo(() => {
    if (totalCount === 100) {
      return {
        label: "100/100 Legal",
        className: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      };
    }
    if (totalCount === 60) {
      return {
        label: "60/60",
        className: "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      };
    }
    return {
      label: `${totalCount} cards`,
      className: "border-amber-600/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    };
  }, [totalCount]);

  const ruleZeroPitch = useMemo(() => {
    const line1 = commander ? `${deckTitle} — Commander: ${commander}` : deckTitle;
    const inferredFormat =
      format || (totalCount === 100 ? "Commander" : totalCount === 60 ? "60-Card" : "Custom");
    const parts = [
      inferredFormat,
      `Colors: ${colorDisplay}`,
      `${totalCount} cards`,
    ];
    const line2 = parts.join(" · ");
    return `${line1}\n${line2}`;
  }, [deckTitle, commander, format, colorDisplay, totalCount]);

  const plaintextDecklist = useMemo(
    () =>
      cards
        .map((c) => `${Math.max(0, Math.floor(c.quantity || 0))} ${c.name}`)
        .join("\n"),
    [cards]
  );

  const handleDeal = () => {
    const shuffled = shuffleDeck(flatCards);
    setHand(shuffled.slice(0, 7));
    setLibrary(shuffled.slice(7));
    setDrawnCards([]);
    setTurn(0);
    setMulligans(0);
    writeStorage("mtgtracker-ach-hand", "1");
    awardAchievement("deal-7-run", { uniqueKey: deckTitle });
  };

  const handleMulligan = () => {
    const shuffled = shuffleDeck(flatCards);
    setHand(shuffled.slice(0, 7));
    setLibrary(shuffled.slice(7));
    setDrawnCards([]);
    setTurn(0);
    setMulligans((prev) => prev + 1);
    awardAchievement("mulligan-maniac", { uniqueKey: deckTitle });
  };

  const handleDrawTurn = () => {
    if (library.length === 0) return;
    const nextCard = library[0];
    const nextTurn = turn + 1;
    setLibrary((prev) => prev.slice(1));
    setTurn(nextTurn);
    setDrawnCards((prev) => [...prev, { turn: nextTurn, name: nextCard }]);
  };

  const handleClear = () => {
    setHand([]);
    setLibrary([]);
    setDrawnCards([]);
    setTurn(0);
    setMulligans(0);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyPitch = async () => {
    try {
      await navigator.clipboard.writeText(ruleZeroPitch);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyPlaintext = async () => {
    try {
      await navigator.clipboard.writeText(plaintextDecklist);
      setCopiedPlaintext(true);
      setTimeout(() => setCopiedPlaintext(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const copyAndLaunch = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(plaintextDecklist);
    } catch {
      // ignore clipboard errors
    }
    window.open(url, "_blank", "noopener,noreferrer");
    awardAchievement("roadie-tested", { uniqueKey: label });
    if (label.includes("MTG Print")) awardAchievement("proxy-shop-regular");
    toast.success(`Copied decklist — opening ${label}`);
  };

  const handleShareDecklist = async () => {
    const base = typeof window === "undefined" ? "/deck-gallery" : `${window.location.origin}${window.location.pathname}`;
    const url = appendRefParam(base);
    try {
      await navigator.clipboard.writeText(url);
      awardAchievement("share-decklist");
      awardAchievement("friend-share-link");
      toast.success("Decklist link copied with your ref code");
    } catch {
      // ignore clipboard errors
    }
  };

  const handleLentChange = (value: string) => {
    setLentTo(value);
    writeStorage(lentKey, value);
  };

  const handleNotesChange = (value: string) => {
    setSandboxNotes(value);
    writeStorage(notesKey, value);
    if (value.trim().length > 0) awardAchievement("play-notes", { uniqueKey: deckTitle });
  };

  return (
    <section
      aria-label={`Playtest workbench for ${deckTitle}`}
      className="bg-card border border-border p-4 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
          <div>
            <span className="text-muted-foreground">Total Cards: </span>
            <span className="font-bold">{totalCount}</span>
          </div>
          <span
            className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-bold ${validatorBadge.className}`}
          >
            {validatorBadge.label}
          </span>
          <div>
            <span className="text-muted-foreground">Unique Slots: </span>
            <span className="font-bold">{cards.length}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Key Cards: </span>
            <span className="font-bold">{makesItHumCount ?? 0}</span>
          </div>
          {hand.length > 0 && (
            <>
              <div>
                <span className="text-muted-foreground">Mulligans: </span>
                <span className="font-bold">{mulligans}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Turn: </span>
                <span className="font-bold">Turn {turn}</span>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleDeal}
            disabled={flatCards.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 border border-primary bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Deal 7
          </button>
          {hand.length > 0 && (
            <button
              type="button"
              onClick={handleDrawTurn}
              disabled={library.length === 0}
              className="inline-flex min-h-9 items-center gap-1.5 border border-primary bg-background px-3 text-xs font-bold text-primary hover:bg-primary/10 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Draw Turn
            </button>
          )}
          <button
            type="button"
            onClick={handleMulligan}
            disabled={flatCards.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Mulligan
          </button>
          {hand.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold text-muted-foreground hover:border-primary hover:text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleShareDecklist()}
            className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary"
          >
            Share Decklist
          </button>
          <button
            type="button"
            onClick={handleCopyPlaintext}
            disabled={cards.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary disabled:opacity-50"
          >
            {copiedPlaintext ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Plaintext
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Pull-List
          </button>
        </div>
      </div>

      {/* Compact Mana-Base Speedometer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-background px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="font-bold uppercase tracking-wider text-muted-foreground">
            Mana-Base Speedometer
          </span>
          <span>
            <strong>{manaSpeedometer.lands}L</strong> /{" "}
            <strong>{manaSpeedometer.spells}S</strong>{" "}
            <span className="text-muted-foreground">
              ({manaSpeedometer.landPct}% lands)
            </span>
          </span>
          <span>
            Low-CMC Density:{" "}
            <strong>
              {manaSpeedometer.cmcPending
                ? "CMC data pending"
                : `${manaSpeedometer.lowCmcPct ?? 0}%`}
            </strong>{" "}
            <span className="text-muted-foreground">
              {!manaSpeedometer.cmcPending &&
                `(${manaSpeedometer.lowCmcSpells} early plays · ${manaSpeedometer.tempoLabel})`}
            </span>
          </span>
        </div>
        <div
          className="flex h-2 w-36 overflow-hidden rounded-sm border border-border bg-muted"
          title={`${manaSpeedometer.lands} lands / ${manaSpeedometer.spells} spells`}
        >
          <span
            className="bg-amber-500/80"
            style={{ width: `${manaSpeedometer.landPct}%` }}
          />
          <span
            className="bg-primary"
            style={{ width: `${Math.max(0, 100 - manaSpeedometer.landPct)}%` }}
          />
        </div>
      </div>

   {hand.length > 0 && (
<div className="border-t border-border pt-3 space-y-4 print:hidden">
<div className="flex flex-wrap items-center justify-between gap-2">
<div className="flex flex-wrap items-center gap-2">
<span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
Opening Hand ({hand.length})
</span>
{mulliganCoach && (
<span
className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${mulliganCoach.className}`}
>
<span>Mulligan Coach: {mulliganCoach.rating}</span>
<span className="opacity-80">({mulliganCoach.reason})</span>
</span>
)}
</div>
<div
className="inline-flex items-center border border-border bg-background p-0.5 text-[11px] font-semibold"
role="group"
aria-label="Hand view mode"
>
<button
type="button"
onClick={() => setHandViewMode("images")}
aria-pressed={handViewMode === "images"}
className={`px-2 py-0.5 transition-colors ${
handViewMode === "images"
? "bg-primary text-primary-foreground font-bold"
: "text-muted-foreground hover:text-foreground"
}`}
>
Card Images
</button>
<button
type="button"
onClick={() => setHandViewMode("text")}
aria-pressed={handViewMode === "text"}
className={`px-2 py-0.5 transition-colors ${
handViewMode === "text"
? "bg-primary text-primary-foreground font-bold"
: "text-muted-foreground hover:text-foreground"
}`}
>
Text
</button>
</div>
</div>
  {handViewMode === "images" ? (
<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
{hand.map((name, idx) => {
const meta = cardMetaMap.get(name.trim().toLowerCase());
const isLand = isLandCard(name, meta);
const img = getCardImageProps(name);
return (
<div key={`${name}-${idx}`} className="flex flex-col gap-1">
<div className="aspect-[488/680] w-full overflow-hidden rounded-md border border-border bg-muted shadow-sm">
<CardImageZoom
src={img.src}
fallbackSrc={img.fallbackSrc}
alt={name}
className="h-full w-full object-cover"
/>
</div>
<Link
href={`/card/${encodeURIComponent(name)}`}
className="block truncate text-[11px] font-semibold leading-tight hover:text-primary"
title={name}
>
{name}
</Link>
<span
className={`inline-flex w-fit items-center border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
isLand
? "border-amber-600/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
: "border-primary/30 bg-primary/10 text-primary"
}`}
>
{isLand ? "Land" : "Spell"}
</span>
</div>
);
})}
</div>
) : (
<div className="flex flex-wrap gap-2">
{hand.map((name, idx) => {
const meta = cardMetaMap.get(name.trim().toLowerCase());
const isLand = isLandCard(name, meta);
return (
<Link
key={`${name}-${idx}`}
href={`/card/${encodeURIComponent(name)}`}
className="inline-flex items-center gap-1.5 border border-border bg-background px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary"
>
<span>{name}</span>
<span className="font-mono text-[10px] text-muted-foreground">
{isLand ? "Land" : "Spell"}
</span>
</Link>
);
})}
</div>
)}

<div className="flex flex-wrap items-center gap-2 print:hidden">
  <button type="button" onClick={() => copyAndLaunch("https://convoke.games/", "Convoke")} className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary">
    Test in Convoke
  </button>
  <button type="button" onClick={() => copyAndLaunch("https://aura0.app/", "Aura")} className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary">
    Sandbox in Aura
  </button>
  <button type="button" onClick={() => copyAndLaunch("https://deckcheck.co/", "DeckCheck")} className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary">
    Check Bracket (DeckCheck)
  </button>
</div>

<div>
<div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
<span>
Drawn Cards ({drawnCards.length}) · Turn {turn}
</span>
<span className="font-mono">{library.length} left</span>
</div>
{drawnCards.length === 0 ? (
<p className="text-xs text-muted-foreground">
Click &ldquo;Draw Turn&rdquo; to goldfish Turn 1, Turn 2, Turn 3, Turn 4+.
</p>
) : handViewMode === "images" ? (
<div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-7">
{drawnCards.map((entry, idx) => {
const meta = cardMetaMap.get(entry.name.trim().toLowerCase());
const isLand = isLandCard(entry.name, meta);
const img = getCardImageProps(entry.name);
return (
<div key={`${entry.turn}-${entry.name}-${idx}`} className="flex flex-col gap-1">
<div className="relative aspect-[488/680] w-full overflow-hidden rounded-md border border-primary/40 bg-muted shadow-sm">
<span className="absolute left-1.5 top-1.5 z-10 rounded border border-primary/40 bg-background/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary shadow-sm">
T{entry.turn}
</span>
<CardImageZoom
src={img.src}
fallbackSrc={img.fallbackSrc}
alt={entry.name}
className="h-full w-full object-cover"
/>
</div>
<Link
href={`/card/${encodeURIComponent(entry.name)}`}
className="block truncate text-[11px] font-semibold leading-tight hover:text-primary"
title={entry.name}
>
{entry.name}
</Link>
<span
className={`inline-flex w-fit items-center border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
isLand
? "border-amber-600/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
: "border-primary/30 bg-primary/10 text-primary"
}`}
>
{isLand ? "Land" : "Spell"}
</span>
</div>
);
})}
</div>
) : (
<div className="flex flex-wrap gap-2">
{drawnCards.map((entry, idx) => {
const meta = cardMetaMap.get(entry.name.trim().toLowerCase());
const isLand = isLandCard(entry.name, meta);
return (
<Link
key={`${entry.turn}-${entry.name}-${idx}`}
href={`/card/${encodeURIComponent(entry.name)}`}
className="inline-flex items-center gap-1.5 border border-primary/40 bg-background px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary"
>
<span className="font-mono text-[10px] font-bold text-primary">
T{entry.turn}
</span>
<span>{entry.name}</span>
<span className="font-mono text-[10px] text-muted-foreground">
{isLand ? "Land" : "Spell"}
</span>
</Link>
);
})}
</div>
)}
</div>
</div>
)}
      

      {/* Tabletop Companion Drawer */}
      <div className="border-t border-border pt-3 print:hidden">
        <button
          type="button"
          onClick={() => setCompanionOpen((prev) => !prev)}
          aria-expanded={companionOpen}
          className="flex w-full items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <span>Tabletop Companion</span>
          {companionOpen ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {companionOpen && (
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {/* Life Total */}
            <div className="border border-border bg-background p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Life Total
                </span>
                <span className="font-mono text-lg font-bold tabular-nums">{life}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setLife(40)}
                  className="border border-border px-2 py-1 text-[11px] font-semibold hover:border-primary hover:text-primary"
                >
                  40 Commander
                </button>
                <button
                  type="button"
                  onClick={() => setLife(25)}
                  className="border border-border px-2 py-1 text-[11px] font-semibold hover:border-primary hover:text-primary"
                >
                  25 Brawl
                </button>
                <button
                  type="button"
                  onClick={() => setLife(20)}
                  className="border border-border px-2 py-1 text-[11px] font-semibold hover:border-primary hover:text-primary"
                >
                  20 60-Card
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setLife((l) => l - 5)}
                  className="border border-border px-2.5 py-1 font-bold hover:border-primary hover:text-primary"
                >
                  -5
                </button>
                <button
                  type="button"
                  onClick={() => setLife((l) => l - 1)}
                  className="border border-border px-2.5 py-1 font-bold hover:border-primary hover:text-primary"
                >
                  -1
                </button>
                <button
                  type="button"
                  onClick={() => setLife((l) => l + 1)}
                  className="border border-border px-2.5 py-1 font-bold hover:border-primary hover:text-primary"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setLife((l) => l + 5)}
                  className="border border-border px-2.5 py-1 font-bold hover:border-primary hover:text-primary"
                >
                  +5
                </button>
              </div>
            </div>

            {/* Commander Damage & Tax */}
            <div className="border border-border bg-background p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Commander Damage
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums">{cmdDamage}</div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setCmdDamage((d) => Math.max(0, d - 1))}
                    aria-label="Decrease Commander Damage"
                    className="inline-flex h-8 w-8 items-center justify-center border border-border font-bold hover:border-primary hover:text-primary"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCmdDamage((d) => d + 1)}
                    aria-label="Increase Commander Damage"
                    className="inline-flex h-8 w-8 items-center justify-center border border-border font-bold hover:border-primary hover:text-primary"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Commander Tax
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums">
                    {cmdTax === 0 ? "0" : `+${cmdTax}`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setCmdTax((t) => Math.max(0, t - 2))}
                    className="border border-border px-2.5 py-1 font-bold hover:border-primary hover:text-primary"
                  >
                    -2
                  </button>
                  <button
                    type="button"
                    onClick={() => setCmdTax((t) => t + 2)}
                    className="border border-border px-2.5 py-1 font-bold hover:border-primary hover:text-primary"
                  >
                    +2
                  </button>
                </div>
              </div>
            </div>

            {/* Quick D20 & Coin Flip */}
            <div className="border border-border bg-background p-3 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Quick Randomizers
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setD20Result(Math.floor(Math.random() * 20) + 1)}
                  className="inline-flex min-h-8 items-center gap-1.5 border border-border px-2.5 text-xs font-semibold hover:border-primary hover:text-primary"
                >
                  <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                  Roll D20
                </button>
                {d20Result !== null && (
                  <span className="font-mono text-xs font-bold tabular-nums">
                    D20: {d20Result}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCoinResult(Math.random() < 0.5 ? "Heads" : "Tails")}
                  className="inline-flex min-h-8 items-center gap-1.5 border border-border px-2.5 text-xs font-semibold hover:border-primary hover:text-primary"
                >
                  Flip Coin
                </button>
                {coinResult !== null && (
                  <span className="font-mono text-xs font-bold">{coinResult}</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Deck Surgery & Local Tools */}
      <div className="border-t border-border pt-3 space-y-3 print:hidden">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Deck Surgery &amp; Local Tools
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {/* Rule-Zero Pitch */}
          <div className="border border-border bg-background p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Rule-Zero Pitch
              </span>
              <button
                type="button"
                onClick={handleCopyPitch}
                className="inline-flex items-center gap-1 border border-border px-2 py-0.5 text-[11px] font-semibold hover:border-primary hover:text-primary"
              >
                {copiedPitch ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    Copy Pitch
                  </>
                )}
              </button>
            </div>
            <pre className="whitespace-pre-line font-mono text-xs text-foreground">
              {ruleZeroPitch}
            </pre>
          </div>

          {/* Lent To */}
          <div className="border border-border bg-background p-3 space-y-2">
            <label
              htmlFor={`lent-to-${slug}`}
              className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              Lent To
            </label>
            <input
              id={`lent-to-${slug}`}
              type="text"
              value={lentTo}
              onChange={(e) => handleLentChange(e.target.value)}
              placeholder="e.g. Alex (Friday night pod)"
              className="w-full border border-border bg-card px-2.5 py-1.5 text-xs focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Cut / Swap Sandbox Notes */}
        <div className="border border-border bg-background p-3 space-y-2">
          <label
            htmlFor={`sandbox-notes-${slug}`}
            className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
          >
            Cut / Swap Sandbox Notes
          </label>
          <textarea
            id={`sandbox-notes-${slug}`}
            rows={3}
            value={sandboxNotes}
            onChange={(e) => handleNotesChange(e.target.value)}
            placeholder="Track potential cuts, swaps, or testing notes for this deck..."
            className="w-full border border-border bg-card px-2.5 py-1.5 text-xs focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Export tray */}
      <div className="border-t border-border pt-3 space-y-2 print:hidden">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          Export
        </div>
        <button
          type="button"
          onClick={() => copyAndLaunch("https://mtgprint.net/", "MTG Print")}
          className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary"
        >
          Print Playtest PDF
        </button>
      </div>
    </section>
  );
}
