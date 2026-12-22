export type ShopCatalogStatus = "coming_soon" | "available";

export interface ShopCatalogEntry {
  slug: string;
  setCode: string;
  title: string;
  tagline: string;
  tier: "digital-pdf";
  status: ShopCatalogStatus;
  gumroadUrl: string;
  freeSampleLabel: string;
  freeSampleDeviceUrl: string;
  freeSamplePrintableUrl: string;
  pages: number;
  decks: string[];
  highlights: string[];
}

export const shopCatalog: ShopCatalogEntry[] = [
  {
    slug: "wilds-of-eldraine-battle-box-12pg",
    setCode: "WOE",
    title: "Wilds of Eldraine Battle Box — 12-Page Storybook Edition",
    tagline:
      "Balanced 40→60 Kitchen-Table / Battle Box — Game-Night Ready (5 Decks + Chaos Pack)",
    tier: "digital-pdf",
    status: "coming_soon",
    gumroadUrl: "",
    freeSampleLabel: "Download Free 2-Page Quick-Reference Sample (PDF)",
    freeSampleDeviceUrl:
      "https://drive.google.com/file/d/1QC8uRWq4XS3zzU62G7ZyQeAWdgJ0qfXr/view?usp=drivesdk",
    freeSamplePrintableUrl:
      "https://drive.google.com/file/d/1o5rpKDtEJh1XlXeyVYKFPfLmVyZRdzIj/view?usp=drivesdk",
    pages: 12,
    decks: [
      "ARD-01 Ardenvale Celebration (W → W/R Knights)",
      "FRT-02 Hylda's Winter Court (U → W/U Frost)",
      "RAT-03 Sweettooth & Vermin (B → B/R Rats)",
      "ADV-04 Embereth Spellweavers (R → U/R Spells)",
      "SWT-05 Wilds Food & Beanstalk (G → B/G Food)",
    ],
    highlights: [
      "3-Layer Generic-First System (commons/uncommons first, pull value rares anytime)",
      "Two airy pages per deck: Deck & Strategy + Upgrades & Bulk Swaps",
      "Custom fairy-tale artwork & circular medallions (zero WotC art in the full edition)",
      "Bonus Page 12: Enchanting Tales Chaos Pack (8 Realm Events + 3 Dials)",
    ],
  },
];
