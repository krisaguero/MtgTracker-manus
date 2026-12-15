export type SharedConceptStatus = "ASSEMBLING" | "CONCEPT" | "TESTING";

export type SharedConceptEntry = {
  id: string;
  title: string;
  commander: string;
  colors: string;
  theme?: string;
  shaped: number;
  status: SharedConceptStatus;
  statusNote?: string;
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
    },
    {
      id: "energy-blink-lab",
      title: "Energy Blink Lab",
      commander: "Satya, Aetherflux Genius",
      colors: "Jeskai",
      shaped: 60,
      status: "TESTING",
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
  ] satisfies SharedConceptEntry[],
};

export const SHARED_CONCEPT_SHELF_TITLE = sharedConceptShelf.title;
export const SHARED_CONCEPT_SHELF_DESCRIPTION = sharedConceptShelf.description;
export const SHARED_CONCEPT_ENTRIES = sharedConceptShelf.entries;
