export type SharedConceptStatus = "ASSEMBLING" | "CONCEPT" | "TESTING";

export type SharedConceptLink = {
  label: string;
  href: string;
};

export type SharedConceptEntry = {
  id: string;
  title: string;
  commander: string;
  colors: string;
  theme?: string;
  shaped: number | null;
  status: SharedConceptStatus;
  statusNote?: string;
  /** Additional commanders are related ideas, not the same commander or deck. */
  relatedCommanders?: string[];
  links?: SharedConceptLink[];
};

export const sharedConceptShelf = {
  title: "Stable o' Commanders",
  description:
    "Half-built concepts stay here until they are promoted to the completed Commander roster. Add card ideas, mark needs, or propose a trade from confirmed household inventory.",
  entries: [
    {
      id: "the-queens-heavy-hitters",
      title: "The Queen's Heavy Hitters",
      commander: "Queen Marchesa",
      colors: "Mardu",
      shaped: 45,
      status: "ASSEMBLING",
    },
    {
      id: "alesha-recursion-workshop",
      title: "Alesha Recursion Workshop",
      commander: "Alesha, Who Smiles at Death",
      colors: "Mardu",
      shaped: 50,
      status: "ASSEMBLING",
    },
    {
      id: "mirris-controlled-combat",
      title: "Mirri's Controlled Combat",
      commander: "Mirri, Weatherlight Duelist",
      colors: "Selesnya",
      shaped: 30,
      status: "CONCEPT",
    },
    {
      id: "krang-in-the-machine",
      title: "Krang in the Machine",
      commander: "Saheeli, the Gifted",
      theme: "Secret: Krang",
      colors: "Izzet",
      shaped: 25,
      status: "CONCEPT",
      statusNote:
        "Saheeli leads the linked concepts; Krang is a main-deck theme. Both source lists are works in progress.",
      links: [
        { label: "Current concept · krang secret izzet", href: "/deck-gallery/deck-moxfield-krang-secret-izzet" },
        { label: "Alternative · Saheeli+Krang (Optimized)", href: "/deck-gallery/deck-moxfield-saheeli-krang-optimized" },
        { label: "Original concept on Moxfield · krisaguero", href: "https://moxfield.com/decks/c5TDM1EW8UO4Kwp-X1ee3A" },
        { label: "Optimized source on Moxfield · krisaguero", href: "https://moxfield.com/decks/6wzj6_DNt02Ib20__duHxQ" },
      ],
    },
    {
      id: "energy-blink-lab",
      title: "Energy Blink Lab",
      commander: "Satya, Aetherflux Genius",
      colors: "Jeskai",
      shaped: 60,
      status: "TESTING",
      relatedCommanders: ["Brago, King Eternal"],
      statusNote:
        "Brago energy builds are related alternatives with a different commander and color identity, not the Satya deck.",
    },
    {
      id: "mothman-proliferation-lab",
      title: "Mothman Proliferation Lab",
      commander: "The Wise Mothman",
      colors: "Sultai",
      shaped: 55,
      status: "ASSEMBLING",
    },
    {
      id: "shredders-scrap-heap",
      title: "Shredder's Scrap Heap",
      commander: "Shredder",
      colors: "Mono-Black",
      shaped: 20,
      status: "CONCEPT",
      statusNote:
        "CONCEPT is the prior build's inferred safe default; this status has not been user-verified.",
    },
    {
      id: "kess-spells-and-locusts",
      title: "Kess · Spells and Locusts",
      commander: "Kess, Dissident Mage",
      colors: "Grixis",
      shaped: null,
      status: "CONCEPT",
      statusNote: "Possible commander; build progress has not been set.",
      links: [
        { label: "kess - locust · Moxfield by krisaguero", href: "https://moxfield.com/decks/yPnmyZm__UukRY9F2gGhLw" },
      ],
    },
  ] satisfies SharedConceptEntry[],
};

export const SHARED_CONCEPT_SHELF_TITLE = sharedConceptShelf.title;
export const SHARED_CONCEPT_SHELF_DESCRIPTION = sharedConceptShelf.description;
export const SHARED_CONCEPT_ENTRIES: SharedConceptEntry[] = sharedConceptShelf.entries;
