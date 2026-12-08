/* Design reminder: hard-edged Dupe-Decks engine; parses inventory exports, matches duplicate card coverage, builds 60-card 1v1 duel decks around themes, and calls Groq proxy or local heuristic fallback. */

export interface InventoryCard {
  name: string;
  quantity: number;
  set?: string;
  rarity?: string;
}

export interface DupeDeckCard {
  name: string;
  quantity: number;
  type:
    "Creature" | "Instant" | "Sorcery" | "Artifact" | "Enchantment" | "Land";
  ownedCount: number;
  isCovered: boolean; // owned >= quantity needed
}

export interface DupeDeckResult {
  title: string;
  theme: string;
  archetype: "Aggro" | "Control" | "Midrange" | "Tempo" | "Combo";
  description: string;
  colors: ("W" | "U" | "B" | "R" | "G")[];
  cards: DupeDeckCard[];
  totalCards: number;
  coveragePercent: number;
  groqPowered: boolean;
}

export interface GroqDeckRecipe {
  theme: string;
  gameplan: string;
  complexity: string;
  budget: string;
  flavor: string;
}

export const DUPE_DECK_THEMES = [
  {
    id: "artifact-aggro",
    name: "Artifact Aggro & Thopters",
    colors: ["W", "R"],
    archetype: "Aggro",
    desc: "Fast artifacts, metalcraft payoffs, and aggressive token swarms.",
  },
  {
    id: "graveyard-reanimator",
    name: "Golgari Graveyard Dredge",
    colors: ["B", "G"],
    archetype: "Midrange",
    desc: "Self-mill, reanimation targets, and recursive value creatures.",
  },
  {
    id: "counter-burn-tempo",
    name: "Izzet Spellslinger & Burn",
    colors: ["U", "R"],
    archetype: "Tempo",
    desc: "Instant-speed interaction, prowess threats, and lethal burn spells.",
  },
  {
    id: "lifegain-midrange",
    name: "Orzhov Lifegain & Drain",
    colors: ["W", "B"],
    archetype: "Midrange",
    desc: "Consistent life gain triggers, blood artist drains, and resilient threats.",
  },
  {
    id: "ramp-stompy",
    name: "Simic Ramp & Sea Monsters",
    colors: ["G", "U"],
    archetype: "Combo",
    desc: "Mana dorks, extra card draw, and devastating top-end finishers.",
  },
  {
    id: "knights-and-dragons",
    name: "Crown & Claw: Knights vs. Dragons",
    colors: ["W", "R"],
    archetype: "Midrange",
    desc: "A storybook duel: brave knights, equipment, and one enormous dragon finisher.",
  },
  {
    id: "treasure-heist",
    name: "The Treasure Heist",
    colors: ["U", "R"],
    archetype: "Tempo",
    desc: "Pirates, clues, and a fast getaway powered by a pile of shiny artifacts.",
  },
  {
    id: "rats-in-the-walls",
    name: "Rats in the Walls",
    colors: ["B"],
    archetype: "Aggro",
    desc: "Tiny swarms, discard pressure, and an unsettling number of rats.",
  },
  {
    id: "web-of-the-wild",
    name: "Web of the Wild",
    colors: ["B", "G"],
    archetype: "Midrange",
    desc: "Spiders, reach, deathtouch, and a forest that fights back.",
  },
  {
    id: "campfire-heroes",
    name: "Campfire Heroes",
    colors: ["W", "G"],
    archetype: "Aggro",
    desc: "A clean, beginner-friendly creature deck with teamwork and combat tricks.",
  },
  {
    id: "graveyard-shift",
    name: "Graveyard Shift",
    colors: ["U", "B"],
    archetype: "Control",
    desc: "Zombies, self-mill, and a slow overnight shift from dead to dangerous.",
  },
  {
    id: "storybook-enchantments",
    name: "Once Upon a Time",
    colors: ["G", "W"],
    archetype: "Midrange",
    desc: "A fairy-tale enchantment deck with heroic creatures and happy endings.",
  },
];

export const GROQ_RECIPE_OPTIONS = {
  gameplan: [
    "Make a fast attack",
    "Trade resources and win late",
    "Play at instant speed",
    "Build a wide token board",
    "Ramp into one giant finisher",
  ],
  complexity: [
    "Very simple: repeatable cards and obvious plays",
    "Clean but clever: a few synergies",
    "Spicy: surprising lines without being complicated",
  ],
  budget: [
    "Use my inventory first and keep missing cards cheap",
    "Mostly common and uncommon replacements",
    "No budget ceiling: prioritize the theme",
  ],
  flavor: [
    "Saturday-morning adventure",
    "Gothic campfire story",
    "High fantasy tournament",
    "Pirate comedy",
    "Kaiju disaster movie",
    "Cozy woodland mystery",
  ],
} as const;

export function buildGroqDeckPrompt(
  recipe: GroqDeckRecipe,
  customNotes = ""
): string {
  return `Build a simple 60-card Magic: The Gathering 1v1 duel deck. Theme: ${recipe.theme}. Game plan: ${recipe.gameplan}. Complexity: ${recipe.complexity}. Budget rule: ${recipe.budget}. Flavor: ${recipe.flavor}. ${customNotes ? `Extra notes: ${customNotes}.` : ""} Use a clean mana curve, a coherent two-color or mono-color identity, no Commander cards or 100-card singleton rules, and no more than four copies of a non-basic card unless the card is a basic land. Prefer cards that are easy for a newer player to understand. Return exactly 60 cards and include a short explanation of the deck's first three turns.`;
}

let inMemoryGroqApiKey = "";

export function loadGroqApiKey(): string {
  // BYOK is intentionally memory-only; remove any legacy copies opportunistically.
  try {
    window.sessionStorage.removeItem("mtg-groq-api-key");
    window.localStorage.removeItem("mtg-groq-api-key");
  } catch {
    /* storage may be unavailable */
  }
  return inMemoryGroqApiKey;
}

export function saveGroqApiKey(key: string): void {
  inMemoryGroqApiKey = key.trim();
  try {
    window.sessionStorage.removeItem("mtg-groq-api-key");
    window.localStorage.removeItem("mtg-groq-api-key");
  } catch {
    /* storage may be unavailable */
  }
}

// Helper to parse pasted inventory CSV / ManaBox / Arena list
export function parseInventoryText(text: string): InventoryCard[] {
  const lines = text.split(/\r?\n/);
  const inventory: InventoryCard[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("#"))
      continue;

    const match = trimmed.match(
      /^(\d+)?[xX]?\s+(.+?)(?:\s+\([A-Z0-9]+\)\s+\d+)?$/
    );
    if (match) {
      const qty = match[1] ? parseInt(match[1], 10) : 1;
      const name = match[2].trim().replace(/\s*\([A-Z0-9]+\).*$/, "");
      if (name) {
        inventory.push({ name, quantity: qty });
      }
    } else {
      inventory.push({ name: trimmed, quantity: 1 });
    }
  }

  return inventory;
}

export async function generateCustomGroqDeck(
  prompt: string,
  inventory: InventoryCard[],
  apiKey: string
): Promise<DupeDeckResult> {
  if (!apiKey) {
    return generateDupeDeck("artifact-aggro", inventory);
  }

  try {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content:
                'You are an expert Magic: The Gathering deck builder. Generate a 60-card 1v1 duel deck list based on the user prompt. Return ONLY valid JSON in this exact shape: {"title": string, "theme": string, "archetype": "Aggro"|"Control"|"Midrange"|"Tempo"|"Combo", "description": string, "colors": ["W"|"U"|"B"|"R"|"G"], "cards": [{"name": string, "quantity": number, "type": "Creature"|"Instant"|"Sorcery"|"Artifact"|"Enchantment"|"Land"}]}. Total cards across all items must equal exactly 60.',
            },
            {
              role: "user",
              content: `Create a 60-card deck for theme/prompt: "${prompt}". Available inventory size: ${inventory.reduce((s, i) => s + i.quantity, 0)} cards.`,
            },
          ],
          temperature: 0.7,
          response_format: { type: "json_object" },
        }),
      }
    );

    if (!response.ok) {
      throw new Error("Groq API request failed");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);

    const inventoryMap = new Map<string, number>();
    for (const item of inventory) {
      inventoryMap.set(
        item.name.toLowerCase(),
        (inventoryMap.get(item.name.toLowerCase()) || 0) + item.quantity
      );
    }

    const cards: DupeDeckCard[] = (parsed.cards || []).map((item: any) => {
      const name = item.name || "Unknown Card";
      const quantity = Number(item.quantity) || 1;
      const type = item.type || "Creature";
      const owned = inventoryMap.get(name.toLowerCase()) || 0;
      const isCovered = owned >= quantity;
      return {
        name,
        quantity,
        type,
        ownedCount: owned,
        isCovered,
      };
    });

    const totalCards = cards.reduce((sum, item) => sum + item.quantity, 0);
    const coveragePercent =
      totalCards > 0
        ? Math.round(
            (cards.reduce(
              (sum, item) => sum + Math.min(item.quantity, item.ownedCount),
              0
            ) /
              totalCards) *
              100
          )
        : 0;

    return {
      title: parsed.title || `${prompt} (Groq Custom)`,
      theme: parsed.theme || prompt,
      archetype: parsed.archetype || "Midrange",
      description:
        parsed.description || "Custom 60-card duel deck generated via Groq AI.",
      colors: parsed.colors || ["W", "U"],
      cards,
      totalCards,
      coveragePercent,
      groqPowered: true,
    };
  } catch {
    return generateDupeDeck("artifact-aggro", inventory);
  }
}

export function generateDupeDeck(
  themeId: string,
  inventory: InventoryCard[]
): DupeDeckResult {
  const theme =
    DUPE_DECK_THEMES.find(t => t.id === themeId) || DUPE_DECK_THEMES[0];
  const inventoryMap = new Map<string, number>();
  for (const item of inventory) {
    inventoryMap.set(
      item.name.toLowerCase(),
      (inventoryMap.get(item.name.toLowerCase()) || 0) + item.quantity
    );
  }

  let rawList: Array<{
    name: string;
    quantity: number;
    type: DupeDeckCard["type"];
  }> = [];

  if (themeId === "artifact-aggro") {
    rawList = [
      { name: "Thraben Inspector", quantity: 4, type: "Creature" },
      { name: "Artifact Worker", quantity: 4, type: "Creature" },
      { name: "Signal Pest", quantity: 4, type: "Creature" },
      { name: "Galvanic Blast", quantity: 4, type: "Instant" },
      { name: "Thoughtcast", quantity: 3, type: "Sorcery" },
      { name: "Procession Kithkin", quantity: 4, type: "Artifact" },
      { name: "Bonesplitter", quantity: 3, type: "Artifact" },
      { name: "Lightning Bolt", quantity: 4, type: "Instant" },
      { name: "Artifact Citadel", quantity: 4, type: "Land" },
      { name: "Mountain", quantity: 10, type: "Land" },
      { name: "Plains", quantity: 10, type: "Land" },
    ];
  } else if (themeId === "graveyard-reanimator") {
    rawList = [
      { name: "Stitcher's Supplier", quantity: 4, type: "Creature" },
      { name: "Grisly Salvage", quantity: 4, type: "Instant" },
      { name: "Satyr Wayfinder", quantity: 4, type: "Creature" },
      { name: "Tarmogoyf", quantity: 3, type: "Creature" },
      { name: "Necromancy", quantity: 3, type: "Enchantment" },
      { name: "Colossal Dreadmaw", quantity: 2, type: "Creature" },
      { name: "Deadly Dispute", quantity: 4, type: "Instant" },
      { name: "Overgrown Tomb", quantity: 4, type: "Land" },
      { name: "Swamp", quantity: 10, type: "Land" },
      { name: "Forest", quantity: 12, type: "Land" },
    ];
  } else if (themeId === "counter-burn-tempo") {
    rawList = [
      { name: "Delver of Secrets", quantity: 4, type: "Creature" },
      { name: "Monastery Swiftspear", quantity: 4, type: "Creature" },
      { name: "Lightning Bolt", quantity: 4, type: "Instant" },
      { name: "Consider", quantity: 4, type: "Instant" },
      { name: "Counterspell", quantity: 4, type: "Instant" },
      { name: "Preordain", quantity: 3, type: "Sorcery" },
      { name: "Play with Fire", quantity: 3, type: "Instant" },
      { name: "Steam Vents", quantity: 4, type: "Land" },
      { name: "Island", quantity: 10, type: "Land" },
      { name: "Mountain", quantity: 10, type: "Land" },
    ];
  } else if (themeId === "lifegain-midrange") {
    rawList = [
      { name: "Soul Warden", quantity: 4, type: "Creature" },
      { name: "Ajani's Pridemate", quantity: 4, type: "Creature" },
      { name: "Viscera Seer", quantity: 3, type: "Creature" },
      { name: "Blood Artist", quantity: 4, type: "Creature" },
      { name: "Fatal Push", quantity: 4, type: "Instant" },
      { name: "Night's Whisper", quantity: 3, type: "Sorcery" },
      { name: "Godless Shrine", quantity: 4, type: "Land" },
      { name: "Plains", quantity: 12, type: "Land" },
      { name: "Swamp", quantity: 12, type: "Land" },
    ];
  } else {
    rawList = [
      { name: "Llanowar Elves", quantity: 4, type: "Creature" },
      { name: "Arbor Elf", quantity: 4, type: "Creature" },
      { name: "Growth Spiral", quantity: 4, type: "Instant" },
      { name: "Cultivate", quantity: 3, type: "Sorcery" },
      { name: "Beast Within", quantity: 3, type: "Instant" },
      { name: "Uro, Titan of Nature's Wrath", quantity: 2, type: "Creature" },
      { name: "Breeding Pool", quantity: 4, type: "Land" },
      { name: "Forest", quantity: 14, type: "Land" },
      { name: "Island", quantity: 12, type: "Land" },
    ];
  }

   const BASIC_LANDS = new Set(["plains", "island", "swamp", "mountain", "forest", "wastes", "snow-covered plains", "snow-covered island", "snow-covered swamp", "snow-covered mountain", "snow-covered forest"]); for (const item of rawList) { if (!BASIC_LANDS.has(item.name.toLowerCase())) { item.quantity = Math.min(item.quantity, 4); } } let total = rawList.reduce((sum, item) => sum + item.quantity, 0); if (total < 60 && rawList.length > 0) { const basicLand = rawList.find((item) => BASIC_LANDS.has(item.name.toLowerCase())); if (basicLand) { basicLand.quantity += 60 - total; } else { rawList.push({ name: "Forest", quantity: 60 - total, type: "Land" }); } } else if (total > 60) { let excess = total - 60; for (let i = rawList.length - 1; i >= 0 && excess > 0; i--) { const take = Math.min(rawList[i].quantity - 1, excess); if (take > 0) { rawList[i].quantity -= take; excess -= take; } } }

  let coveredCount = 0;
  const cards: DupeDeckCard[] = rawList.map(item => {
    const owned = inventoryMap.get(item.name.toLowerCase()) || 0;
    const isCovered = owned >= item.quantity;
    if (isCovered) coveredCount += item.quantity;
    return {
      name: item.name,
      quantity: item.quantity,
      type: item.type,
      ownedCount: owned,
      isCovered,
    };
  });

  const totalCards = cards.reduce((sum, item) => sum + item.quantity, 0);
  const coveragePercent = Math.round(
    (cards.reduce(
      (sum, item) => sum + Math.min(item.quantity, item.ownedCount),
      0
    ) /
      totalCards) *
      100
  );

  return {
    title: `${theme.name} (Dupe-Deck)`,
    theme: theme.name,
    archetype: theme.archetype as any,
    description: theme.desc,
    colors: theme.colors as any,
    cards,
    totalCards,
    coveragePercent,
    groqPowered: false,
  };
}
