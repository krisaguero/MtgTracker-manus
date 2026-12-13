import type { DeckGalleryCard } from "@/lib/deckGallery";

export interface PreconUpgradeSwap {
  add: string;
  cut: string;
  priceLabel: string;
  note: string;
}

export interface PreconUpgradeRadarEntry {
  slug: string;
  deckName: string;
  setCode: string;
  radarDate: string;
  articleSlug: string;
  decision: "Buy for play" | "Wait" | "Skip";
  decisionSummary: string;
  totalBudgetLabel: string;
  hasUpgradedList: boolean;
  swaps: PreconUpgradeSwap[];
}

export interface UpgradedDeckCard extends DeckGalleryCard {
  isNew?: boolean;
}

export const PRECON_UPGRADE_RADAR_ENTRIES: PreconUpgradeRadarEntry[] = [
  {
    slug: "precon-tdc-abzan-armor",
    deckName: "Abzan Armor",
    setCode: "TDC",
    radarDate: "December 12, 2026",
    articleSlug: "daily-precon-upgrade-radar-2026-12-12",
    decision: "Buy for play",
    decisionSummary:
      "Two cheap, high-impact toughness payoffs fix the top-end clunkiness for $1.21-$1.24 total nonfoil.",
    totalBudgetLabel: "$1.21-$1.24 nonfoil",
    hasUpgradedList: true,
    swaps: [
      {
        add: "Doran, Besieged by Time",
        cut: "Towering Titan",
        priceLabel: "$0.44-$0.47 nonfoil",
        note: "Redundant toughness-matters commander/engine piece that lowers the curve over Towering Titan.",
      },
      {
        add: "Bedrock Tortoise",
        cut: "Zetalpa, Primal Dawn",
        priceLabel: "$0.77 nonfoil",
        note: "Grants hexproof to your board on your turn and turns toughness into combat damage without an 8-mana bottleneck.",
      },
    ],
  },
  {
    slug: "precon-ecc-dance-of-the-elements",
    deckName: "Dance of the Elements",
    setCode: "ECC",
    radarDate: "December 12, 2026",
    articleSlug: "daily-precon-upgrade-radar-2026-12-12",
    decision: "Buy for play",
    decisionSummary:
      "Immediate Elemental synergy upgrades under $0.60 total nonfoil, trimming slow non-Elemental enchantments.",
    totalBudgetLabel: "$0.48-$0.60 nonfoil",
    hasUpgradedList: true,
    swaps: [
      {
        add: "Twinflame Travelers",
        cut: "Hoofprints of the Stag",
        priceLabel: "~$0.15-$0.27 nonfoil",
        note: "Doubles Elemental triggers/copies cleanly instead of waiting on slow draw-counter buildup.",
      },
      {
        add: "Champion of the Path",
        cut: "Belonging",
        priceLabel: "$0.33 nonfoil",
        note: "Tightens Elemental tempo and board pressure over a low-impact enchantment slot.",
      },
    ],
  },
  {
    slug: "precon-c14-peer-through-time",
    deckName: "Peer Through Time",
    setCode: "C14",
    radarDate: "December 12, 2026",
    articleSlug: "daily-precon-upgrade-radar-2026-12-12",
    decision: "Wait",
    decisionSummary:
      "Old Deck, New Mechanic watch: pair with Nauctis from Secrets of Strixhaven, but wait until the Feb 5, 2027 release.",
    totalBudgetLabel: "Wait until Feb 5, 2027",
    hasUpgradedList: false,
    swaps: [
      {
        add: "Nauctis (Secrets of Strixhaven)",
        cut: "Hold flexible mono-blue top-end slot",
        priceLabel: "Releases Feb 5, 2027 (Wait)",
        note: "Do not pay pre-release/early hype prices; revisit once Secrets of Strixhaven supply hits on February 5, 2027.",
      },
    ],
  },
  {
    slug: "precon-c18-exquisite-invention",
    deckName: "Exquisite Invention",
    setCode: "C18",
    radarDate: "December 12, 2026",
    articleSlug: "daily-precon-upgrade-radar-2026-12-12",
    decision: "Skip",
    decisionSummary:
      "Leave alone today: no urgent Dec 12, 2026 penny-pincher swap beats keeping the stock Saheeli artifact shell intact.",
    totalBudgetLabel: "$0.00 today",
    hasUpgradedList: false,
    swaps: [],
  },
];

export function getPreconUpgradeRadar(
  slugOrId: string | undefined
): PreconUpgradeRadarEntry | undefined {
  if (!slugOrId) return undefined;
  const key = slugOrId.trim().toLowerCase();
  return PRECON_UPGRADE_RADAR_ENTRIES.find((item) => item.slug === key);
}

export function buildUpgradedDecklist(
  stockCards: DeckGalleryCard[],
  swaps: PreconUpgradeSwap[]
): UpgradedDeckCard[] {
  const cutCounts = new Map<string, number>();
  for (const swap of swaps) {
    const k = swap.cut.trim().toLowerCase();
    cutCounts.set(k, (cutCounts.get(k) ?? 0) + 1);
  }

  const next: UpgradedDeckCard[] = [];
  for (const card of stockCards) {
    const k = card.name.trim().toLowerCase();
    const toCut = cutCounts.get(k) ?? 0;
    if (toCut > 0) {
      const remaining = card.quantity - toCut;
      cutCounts.set(k, Math.max(0, toCut - card.quantity));
      if (remaining > 0) {
        next.push({ name: card.name, quantity: remaining });
      }
    } else {
      next.push({ name: card.name, quantity: card.quantity });
    }
  }

  for (const swap of swaps) {
    next.unshift({
      name: swap.add,
      quantity: 1,
      isNew: true,
    });
  }

  return next;
}

export function formatDecklistPlaintext(cards: Array<{ name: string; quantity: number }>): string {
  return cards.map((card) => `${card.quantity} ${card.name}`).join("\n");
}
