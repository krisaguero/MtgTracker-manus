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
  format: string;
  featuredMatchup: string;
  pages: number | null;
  decks: string[];
  highlights: string[];
  artistCredits?: string[];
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
    format: "5 × 40 Core + Chaos Pack",
    featuredMatchup: "Ardenvale Celebration vs. Sweettooth & Vermin",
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
      "* Website updates may not appear in printed versions.",
    ],
  },
  {
    slug: "theros-block-battle-box",
    setCode: "THS/BNG/JOU",
    title: "Theros Block Battle Box",
    tagline: "Free 2-page quick-reference samples; full edition coming soon",
    tier: "digital-pdf",
    status: "coming_soon",
    gumroadUrl: "",
    freeSampleLabel: "Free 2-page quick-reference samples (PDF)",
    freeSampleDeviceUrl:
      "https://drive.google.com/file/d/1hkIeWt5BarHl6pbFW9BGCD5U7PsXbyf4/view?usp=drivesdk",
    freeSamplePrintableUrl:
      "https://drive.google.com/file/d/1TbGbAPEljkrcthInbjZ9MXy4ZVHkVVrH/view?usp=drivesdk",
    format: "2 × 40-card Core decks",
    featuredMatchup: "Akroan Shield-Wall vs. Nyx Constellation",
    pages: null,
    decks: ["Akroan Shield-Wall (W/R)", "Nyx Constellation (B/G)"],
    highlights: [
      "Free dark-device and ink-saving samples each show 12 card-art tiles",
      "Four full vertical card previews and a quick matchup guide",
      "* Website updates may not appear in printed versions.",
    ],
    artistCredits: [
      "Akroan Crusader — Johann Bodin",
      "Lagonna-Band Trailblazer — James Zapata",
      "Wingsteed Rider — Cynthia Sheppard",
      "Gods Willing — Mark Winters",
      "Favored Hoplite — Winona Nelson",
      "Ordeal of Heliod — Lucas Graciano",
      "Sedge Scorpion — John Stanko",
      "Pharika's Chosen — Jonas De Ro",
      "Voyaging Satyr — Tyler Jacobson",
      "Leafcrown Dryad — Volkan Baǵa",
      "Commune with the Gods — Aleksi Briclot",
      "Gray Merchant of Asphodel — Robbie Trevino",
    ],
  },
  {
    slug: "mirage-masques-battle-box",
    setCode: "MIR/NEM/MMQ",
    title: "Mirage & Masques Battle Box",
    tagline: "Free 2-page quick-reference samples; full edition coming soon",
    tier: "digital-pdf",
    status: "coming_soon",
    gumroadUrl: "",
    freeSampleLabel: "Free 2-page quick-reference samples (PDF)",
    freeSampleDeviceUrl:
      "https://drive.google.com/file/d/1xvVLn6RIkGSphn4r7B5R_8yQFIlsupqo/view?usp=drivesdk",
    freeSamplePrintableUrl:
      "https://drive.google.com/file/d/1nGhzbTKDHKMNBnkRN3OeWV00nSSAbl5t/view?usp=drivesdk",
    format: "2 × 40-card Core decks",
    featuredMatchup: "Jamuraan Vanguard vs. Mercadian Shadow-Court",
    pages: null,
    decks: ["Jamuraan Vanguard (W/G)", "Mercadian Shadow-Court (B/R)"],
    highlights: [
      "Free dark-device and ink-saving samples each show 12 card-art tiles",
      "Four full vertical card previews and a quick matchup guide",
      "* Website updates may not appear in printed versions.",
    ],
    artistCredits: [
      "Mtenda Herder — Zina Saunders",
      "Femeref Knight — Tony Roberts",
      "Ekundu Griffin — David A. Cherry",
      "Rampant Growth — Pat Lewis",
      "Pacifism — Robert Bliss",
      "Invigorate — Dan Frazier",
      "Cateran Persuader — Carl Critchlow",
      "Searing Spear Askari — Richard Kane Ferguson",
      "Skulking Ghost — Robert Bliss",
      "Vendetta — Dan Frazier",
      "Kris Mage — Matthew D. Wilson",
      "Flame Rift — Ben Thompson",
    ],
  },
  {
    slug: "kld-aer-aether-and-foundry",
    setCode: "KLD/AER",
    title: "Aether & Foundry (KLD/AER Energy & Vehicles Box)",
    tagline: "Balanced 40→60 Kitchen-Table Battle Box — Game-Night Ready",
    tier: "digital-pdf",
    status: "coming_soon",
    gumroadUrl: "",
    freeSampleLabel: "Free 2-page quick-reference samples (PDF)",
    freeSampleDeviceUrl:
      "https://drive.google.com/file/d/1wmoorX6RXaP9PkdrkZdzoimQlpQuKInK/view?usp=drivesdk",
    freeSamplePrintableUrl:
      "https://drive.google.com/file/d/1s-Kg2VK8b8p6rzJxocEq10pldxTe390C/view?usp=drivesdk",
    format: "2 × 40 Core + 20-Card Zero-Cut Upgrade Packs",
    featuredMatchup: "Aether-Drive Fleet (UW) vs. Foundry Crusher Crew (RG)",
    pages: null,
    decks: ["Aether-Drive Fleet (UW)", "Foundry Crusher Crew (RG)"],
    highlights: [
      "Free 2-page dark-device and ink-saving samples",
      "Scryfall artist credits for the named art slots are listed beside the downloads",
      "* Website updates may not appear in printed versions.",
    ],
    artistCredits: [
      "Aether Swooper — James Ryman",
      "Aether Inspector — Sidharth Chaturvedi",
      "Irontread Crusher — Jason A. Engle",
      "Sweatworks Brawler — Zack Stella",
    ],
  },
  {
    slug: "magic-origins-ori-battle-box",
    setCode: "ORI",
    title: "Magic Origins (ORI) — Vanilla Starter Battle Box",
    tagline:
      "Five beginner-friendly 40→60 deck concepts; free 2-page quick-start samples for the featured duel",
    tier: "digital-pdf",
    status: "coming_soon",
    gumroadUrl: "",
    freeSampleLabel: "Free 2-page quick-start samples (PDF)",
    freeSampleDeviceUrl:
      "https://drive.google.com/file/d/1EoxvfNVos01r628v40XPpPMgKcNdWT7X/view?usp=drivesdk",
    freeSamplePrintableUrl:
      "https://drive.google.com/file/d/14JcV9HsHM6yKIzA-xsMerqxBcVwd8HpJ/view?usp=drivesdk",
    format: "5 × 40 Core + 20-card modular upgrades (40→60)",
    featuredMatchup:
      "Akros & Theros Vanguard (W) vs. Dominaria's Dark Pact (B)",
    pages: null,
    decks: [
      "ORI-01 Akros & Theros Vanguard (W → W/R)",
      "ORI-02 Vryn & Kaladesh Skies (U → U/R)",
      "ORI-03 Dominaria's Dark Pact (B → B/R)",
      "ORI-04 Regatha Ember Corps (R → R/G)",
      "ORI-05 Lorwyn Glade & Beasts (G → G/W)",
    ],
    highlights: [
      "The free 2-page samples include both ORI-01 and ORI-03 Core 40 lists",
      "Five starter-color archetypes previewed; the featured sample duel uses white Renown and black sacrifice themes",
      "* Website updates may not appear in printed versions.",
    ],
    artistCredits: [
      "Topan Freeblade — Johannes Voss",
      "Aspiring Aeronaut — Willian Murai",
      "Nantuko Husk — Carl Critchlow",
      "Ghirapur Gearcrafter — Victor Adame Minguez",
      "Shaman of the Pack — Dan Murayama Scott",
      "Leaf Gilder — Quinton Hoover",
    ],
  },
  {
    slug: "rix-golden-city-battle-box",
    setCode: "RIX",
    title: "Golden City Battle Box (RIX 5-Deck System)",
    tagline: "Balanced 40→60 Kitchen-Table Battle Box — Game-Night Ready",
    tier: "digital-pdf",
    status: "coming_soon",
    gumroadUrl: "",
    freeSampleLabel:
      "Free 2-Page Quick-Reference Sample (PDF) — pending public release",
    freeSampleDeviceUrl: "",
    freeSamplePrintableUrl: "",
    format: "5 × 40 Core + 20-Card Zero-Cut Upgrade Packs",
    featuredMatchup: "Sun-Crest Stampede (RG) vs. Dusk Legion Aristocrats (WB)",
    pages: null,
    decks: [
      "Sun-Crest Stampede (RG)",
      "Dusk Legion Aristocrats (WB)",
      "Three additional decks — details pending public release",
    ],
    highlights: [
      "Free 2-page dark-device and ink-saving samples are pending public release",
      "Public links remain unpopulated pending sample and credit verification",
      "* Website updates may not appear in printed versions.",
    ],
  },
];
