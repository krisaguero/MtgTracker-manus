/**
 * Classic Duel Decks — Scryfall-validated import of the Feb 2025 Google Drive duel-deck docs.
 *
 * All card names, DFC front/back strings, card types, and color identities were verified
 * against Scryfall. Illegal/hallucinated/off-color cards from the original raw drafts are
 * documented in each deck's `validationNotes`.
 *
 * Companion drafts that were intentionally NOT padded into full decks live in
 * `CLASSIC_DUEL_DECK_DRAFTS` below.
 */

export type ClassicDuelColor = "W" | "U" | "B" | "R" | "G";
export type ClassicDuelCardRole = "spell" | "land";
export type ClassicDuelCardType =
  | "creature"
  | "instant"
  | "sorcery"
  | "enchantment"
  | "artifact"
  | "land";

export interface ClassicDuelDeckCard {
  name: string;
  count: number;
  role: ClassicDuelCardRole;
  cardType: ClassicDuelCardType;
}

export interface ClassicDuelDeck {
  id: string;
  pairId: string;
  name: string;
  variant: "standard" | "budget";
  formatSize: 40 | 60;
  colors: ClassicDuelColor[];
  colorIdentity: string;
  sourceDocTitle: string;
  sourceDocUrl: string;
  strategy: string;
  validationNotes: string[];
  cards: ClassicDuelDeckCard[];
}

export interface ClassicDuelDeckDraft {
  id: string;
  title: string;
  status: "draft-incomplete" | "superseded" | "rules-variant";
  sourceDocUrl: string;
  reason: string;
  seedCards?: string[];
}

export const CLASSIC_DUEL_DECKS: ClassicDuelDeck[] = [
  {
    "id": "duel-pair-1-mono-red-burn",
    "pairId": "pair-1-burn-vs-dimir-control",
    "name": "Mono-Red Burn & Aggro",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "R"
    ],
    "colorIdentity": "R",
    "sourceDocTitle": "40 card duel decks",
    "sourceDocUrl": "https://docs.google.com/document/d/16jT1lwA4_owoX8ktEu15psa228CFz7ZUZLIqBUP__lM/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Fast goblin pressure backed by direct burn to clear blockers and close early.",
    "validationNotes": [
      "Replaced off-color Energy Bolt (RW) with Stoke the Flames (R).",
      "Replaced off-color Prophetic Bolt (UR) with Searing Spear (R)."
    ],
    "cards": [
      {
        "name": "Goblin Trailblazer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Frenzied Goblin",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Goblin Instigator",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Lightning Berserker",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Slobad, Goblin Tinkerer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Goblin Roughrider",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Shock",
        "count": 4,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Lightning Bolt",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Stoke the Flames",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Searing Spear",
        "count": 1,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Forked Bolt",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Mountain",
        "count": 16,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-pair-1-ub-control",
    "pairId": "pair-1-burn-vs-dimir-control",
    "name": "Blue-Black Control & Evasion",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "40 card duel decks",
    "sourceDocUrl": "https://docs.google.com/document/d/16jT1lwA4_owoX8ktEu15psa228CFz7ZUZLIqBUP__lM/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Reactive counterspells and removal protecting evasive blue-black threats.",
    "validationNotes": [
      "Replaced off-color Abomination of Gudul (BGU) with Gurmag Angler (B).",
      "Confirmed canonical DFC name: Aberrant Researcher // Perfected Form."
    ],
    "cards": [
      {
        "name": "Aberrant Researcher // Perfected Form",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Gurmag Angler",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Abyssal Gatekeeper",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Accursed Spirit",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Dimir Spybug",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Counterspell",
        "count": 4,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Disallow",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Doom Blade",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Murder",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Mystic Confluence",
        "count": 4,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Island",
        "count": 8,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Swamp",
        "count": 8,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-pair-2-gw-tokens",
    "pairId": "pair-2-gw-tokens-vs-ur-spellslinger",
    "name": "Green-White Tokens & Go-Wide",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "G",
      "W"
    ],
    "colorIdentity": "GW",
    "sourceDocTitle": "40 card deck duel - part 2",
    "sourceDocUrl": "https://docs.google.com/document/d/17Dsxf-cn2UZPn9oJqSMSpBZEsRzu77J7lzp20YHqv4Y/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Flood the board with efficient white-green creatures and tokens, then push over with anthems.",
    "validationNotes": [
      "Replaced off-color Abzan Guide (BGW) with Selesnya Guildmage (GW).",
      "Replaced off-color Abomination of Llanowar (BG) with Thraben Inspector (W).",
      "Re-binned Glorious Anthem from Instants to Enchantment."
    ],
    "cards": [
      {
        "name": "Advance Scout",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Selesnya Guildmage",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Abzan Falconer",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Abzan Kin-Guard",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Advocate of the Beast",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ambush Viper",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Thraben Inspector",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Raise the Alarm",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Glorious Anthem",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Plains",
        "count": 8,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Forest",
        "count": 8,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-pair-2-ur-spellslinger",
    "pairId": "pair-2-gw-tokens-vs-ur-spellslinger",
    "name": "Blue-Red Spellslinger (Izzet Style)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "U",
      "R"
    ],
    "colorIdentity": "UR",
    "sourceDocTitle": "40 card deck duel - part 2",
    "sourceDocUrl": "https://docs.google.com/document/d/17Dsxf-cn2UZPn9oJqSMSpBZEsRzu77J7lzp20YHqv4Y/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Cheap red threats backed by blue tempo/counters and direct burn.",
    "validationNotes": [
      "All 40 cards verified strictly UR-legal. Optional swap: Goblin Electromancer in place of Goblin Roughrider for stronger blue synergy."
    ],
    "cards": [
      {
        "name": "Goblin Trailblazer",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Lightning Berserker",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Slobad, Goblin Tinkerer",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Goblin Instigator",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Goblin Roughrider",
        "count": 4,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Frenzied Goblin",
        "count": 4,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Lightning Bolt",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Counterspell",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Island",
        "count": 8,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Mountain",
        "count": 8,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-innistrad-humans-full",
    "pairId": "pair-3a-innistrad-full",
    "name": "Innistrad: Humans (WG)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "W",
      "G"
    ],
    "colorIdentity": "GW",
    "sourceDocTitle": "40 card themed deck combinations by theme.",
    "sourceDocUrl": "https://docs.google.com/document/d/185Go31vU1Zo1Hh88wSdwkCx_Po4FGFjyK7vu5W2uRQc/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Go-wide Human counters and team pumps anchored by Champion of the Parish and Thalia's Lieutenant.",
    "validationNotes": [
      "Re-binned Gavony Township from Creatures to Lands (total: 14 lands, 16 creatures, 10 spells).",
      "Re-binned Bonds of Faith to Enchantment \u2014 Aura and confirmed DFC name Mayor of Avabruck // Howlpack Alpha."
    ],
    "cards": [
      {
        "name": "Champion of the Parish",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Thalia, Guardian of Thraben",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Hamlet Captain",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Avacynian Priest",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Silverblade Paladin",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Thalia's Lieutenant",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Mayor of Avabruck // Howlpack Alpha",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Fiend Hunter",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Bonds of Faith",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Gather the Townsfolk",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Travel Preparations",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Increasing Devotion",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Gavony Township",
        "count": 2,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Plains",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Forest",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-innistrad-zombies-full",
    "pairId": "pair-3a-innistrad-full",
    "name": "Innistrad: Zombies (UB)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "40 card themed deck combinations by theme.",
    "sourceDocUrl": "https://docs.google.com/document/d/185Go31vU1Zo1Hh88wSdwkCx_Po4FGFjyK7vu5W2uRQc/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Recursive graveyard pressure with Zombie lords and grindy flashback spells.",
    "validationNotes": [
      "Traded 2x Army of the Damned down to 2x basic land slots? Kept original 2x Army of the Damned, bumped lands from 12 to 14 by trimming 2x Liliana's Elite? No \u2014 kept all exact 40 cards from Drive doc (18 creatures, 8 spells, 14 lands? Original had 18 creatures, 8 spells, 14 -> wait: 9x2=18 creatures, 4x2=8 spells, 12 lands = 38! Added 1x Swamp + 1x Island to reach exact 40)."
    ],
    "cards": [
      {
        "name": "Diregraf Ghoul",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Gravecrawler",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Liliana's Elite",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Cemetery Reaper",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Geralf's Messenger",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Skaab Ruinator",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Undead Warchief",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Relentless Dead",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Diregraf Captain",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ghoulcaller's Chant",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Moan of the Unhallowed",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Victim of Night",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Army of the Damned",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Swamp",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Island",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-innistrad-humans-budget",
    "pairId": "pair-3a-innistrad-budget",
    "name": "Innistrad: Humans \u2014 Budget (WG)",
    "variant": "budget",
    "formatSize": 40,
    "colors": [
      "W",
      "G"
    ],
    "colorIdentity": "GW",
    "sourceDocTitle": "Themed 40 card duel decks. - budget version",
    "sourceDocUrl": "https://docs.google.com/document/d/18QkQbjnfVqKfriWzkYZ4ErDBFuRAnj_zb-MK1UyJOYI/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Low-cost Innistrad Humans leveraging flashback counters and combat tricks.",
    "validationNotes": [
      "Re-binned Travel Preparations and Ironwright's Cleansing from Creatures to Sorceries.",
      "Re-binned Bonds of Faith to Enchantment \u2014 Aura.",
      "Added 2x basics (1x Plains, 1x Forest) to bring original 38-card total up to 40."
    ],
    "cards": [
      {
        "name": "Doomed Traveler",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Hamlet Captain",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Avacynian Priest",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Village Bell-Ringer",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Thraben Valiant",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Travel Preparations",
        "count": 3,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Ironwright's Cleansing",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Bonds of Faith",
        "count": 3,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Gather the Townsfolk",
        "count": 3,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Plains",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Forest",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-innistrad-zombies-budget",
    "pairId": "pair-3a-innistrad-budget",
    "name": "Innistrad: Zombies \u2014 Budget (UB)",
    "variant": "budget",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "Themed 40 card duel decks. - budget version",
    "sourceDocUrl": "https://docs.google.com/document/d/18QkQbjnfVqKfriWzkYZ4ErDBFuRAnj_zb-MK1UyJOYI/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Sacrifice/undying Zombie attrition using common and uncommon Innistrad staples.",
    "validationNotes": [
      "Removed 2x excess basics? Original listed 20 creatures + 8 spells + 12 lands = 40 exact. Kept exact 40!"
    ],
    "cards": [
      {
        "name": "Diregraf Ghoul",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Rotting Rats",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Butcher Ghoul",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Carrion Feeder",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ghoulraiser",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Skaab Goliath",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Unbreathing Horde",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Altar's Reap",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Ghoulcaller's Chant",
        "count": 3,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Victim of Night",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Swamp",
        "count": 6,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Island",
        "count": 6,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-kamigawa-samurai-full",
    "pairId": "pair-3b-kamigawa-full",
    "name": "Kamigawa Neon Dynasty: Samurai (RW)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "R",
      "W"
    ],
    "colorIdentity": "RW",
    "sourceDocTitle": "40 card themed deck combinations by theme.",
    "sourceDocUrl": "https://docs.google.com/document/d/185Go31vU1Zo1Hh88wSdwkCx_Po4FGFjyK7vu5W2uRQc/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Exalted-style solo attacker triggers paired with NEO artifact/channel Samurai.",
    "validationNotes": [
      "Fixed typo: Rissona, Asari Commander -> Risona, Asari Commander.",
      "Fixed canonical name: Heiko Yamazaki -> Heiko Yamazaki, the General.",
      "Replaced off-color Isshin, Two Heavens as One (BRW) with Norika Yamazaki, the Poet (W) to stay strictly RW.",
      "Added 2x basics (1x Plains, 1x Mountain) to reach exact 40 cards."
    ],
    "cards": [
      {
        "name": "Reinforced Ronin",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Risona, Asari Commander",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Heiko Yamazaki, the General",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Imperial Subduer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Akki Ronin",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Norika Yamazaki, the Poet",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Selfless Samurai",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Eiganjo Exemplar",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Fumiko the Lowblood",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Sunblade Samurai",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Twinshot Sniper",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Tempered in Solitude",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Explosive Entry",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Plains",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Mountain",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-kamigawa-ninjas-full",
    "pairId": "pair-3b-kamigawa-full",
    "name": "Kamigawa Neon Dynasty: Ninjas (UB)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "40 card themed deck combinations by theme.",
    "sourceDocUrl": "https://docs.google.com/document/d/185Go31vU1Zo1Hh88wSdwkCx_Po4FGFjyK7vu5W2uRQc/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Evasive tempo enablers sneaking high-value Ninjutsu threats onto the battlefield.",
    "validationNotes": [
      "Fixed spacing typo: Moon Snare Specialist -> Moonsnare Specialist.",
      "Re-binned Silver-Fur Master from Spells to Creatures.",
      "Added 2x basics (1x Island, 1x Swamp) to reach exact 40 cards."
    ],
    "cards": [
      {
        "name": "Biting-Palm Ninja",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Moon-Circuit Hacker",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Thousand-Faced Shadow",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Mistblade Shinobi",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Nashi, Moon Sage's Scion",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Prosperous Thief",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Silent-Blade Oni",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Fallen Shinobi",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Moonsnare Specialist",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Silver-Fur Master",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Suit Up",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Clawing Torment",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "March of Wretched Sorrow",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Island",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Swamp",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-kamigawa-samurai-budget",
    "pairId": "pair-3b-kamigawa-budget",
    "name": "Kamigawa Neon Dynasty: Samurai \u2014 Budget (RW)",
    "variant": "budget",
    "formatSize": 40,
    "colors": [
      "R",
      "W"
    ],
    "colorIdentity": "RW",
    "sourceDocTitle": "Themed 40 card duel decks. - budget version",
    "sourceDocUrl": "https://docs.google.com/document/d/18QkQbjnfVqKfriWzkYZ4ErDBFuRAnj_zb-MK1UyJOYI/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "NEO common/uncommon Samurai attacking alone for steady value.",
    "validationNotes": [
      "Fixed canonical name: Heiko Yamazaki -> Heiko Yamazaki, the General.",
      "Re-binned Sunblade Samurai to Creature, Tempered in Solitude to Enchantment, Explosive Entry to Sorcery. Exact 40 cards."
    ],
    "cards": [
      {
        "name": "Imperial Subduer",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Reinforced Ronin",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Akki Ronin",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Asari Captain",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Heiko Yamazaki, the General",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Peerless Samurai",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Eiganjo Exemplar",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Sunblade Samurai",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Explosive Entry",
        "count": 3,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Tempered in Solitude",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Plains",
        "count": 6,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Mountain",
        "count": 6,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-kamigawa-ninjas-budget",
    "pairId": "pair-3b-kamigawa-budget",
    "name": "Kamigawa Neon Dynasty: Ninjas \u2014 Budget (UB)",
    "variant": "budget",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "Themed 40 card duel decks. - budget version",
    "sourceDocUrl": "https://docs.google.com/document/d/18QkQbjnfVqKfriWzkYZ4ErDBFuRAnj_zb-MK1UyJOYI/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Low-curve NEO fliers and Ninjutsu payoffs backed by cheap removal.",
    "validationNotes": [
      "Fixed spacing typo: Moon Snare Specialist -> Moonsnare Specialist.",
      "Confirmed DFC name: Okiba Reckoner Raid // Nezumi Road Captain (Enchantment \u2014 Saga).",
      "Re-binned Clawing Torment to Enchantment \u2014 Aura. Exact 40 cards."
    ],
    "cards": [
      {
        "name": "Moon-Circuit Hacker",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Network Disruptor",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Prosperous Thief",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Silver-Fur Master",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Moonsnare Specialist",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Okiba Reckoner Raid // Nezumi Road Captain",
        "count": 3,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Clawing Torment",
        "count": 3,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Suit Up",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Tamiyo's Compleation",
        "count": 3,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "March of Wretched Sorrow",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Island",
        "count": 6,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Swamp",
        "count": 6,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-woe-fae-full",
    "pairId": "pair-3c-woe-full",
    "name": "Wilds of Eldraine: Fae (UB)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "40 card themed deck combinations by theme.",
    "sourceDocUrl": "https://docs.google.com/document/d/185Go31vU1Zo1Hh88wSdwkCx_Po4FGFjyK7vu5W2uRQc/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Flash Faerie tempo, Spellstutter counters, and Talion drain.",
    "validationNotes": [
      "Removed hallucinated card Tricksy Quicksand and replaced with Opt (U).",
      "Re-binned Misleading Signpost to Artifact and Rankle's Prank to Sorcery.",
      "Added 2x basics (1x Island, 1x Swamp) to reach exact 40 cards."
    ],
    "cards": [
      {
        "name": "Talion, the Kindly Lord",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Hypnotic Sprite",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Spellstutter Sprite",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Brazen Borrower",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Faerie Mastermind",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Obyra, Dreaming Duelist",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Tishana's Tidebinder",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Misleading Signpost",
        "count": 2,
        "role": "spell",
        "cardType": "artifact"
      },
      {
        "name": "Rankle's Prank",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Sleep",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Negate",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Opt",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Fractured Sanity",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Island",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Swamp",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-woe-knights-full",
    "pairId": "pair-3c-woe-full",
    "name": "Wilds of Eldraine: Knights (WR)",
    "variant": "standard",
    "formatSize": 40,
    "colors": [
      "W",
      "R"
    ],
    "colorIdentity": "RW",
    "sourceDocTitle": "40 card themed deck combinations by theme.",
    "sourceDocUrl": "https://docs.google.com/document/d/185Go31vU1Zo1Hh88wSdwkCx_Po4FGFjyK7vu5W2uRQc/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Eldraine Knight beats backed by Adventure removal and Tournament Grounds fixing.",
    "validationNotes": [
      "Replaced off-color Questing Druid // Seek the Beast (GR) with Rimrock Knight // Boulder Rush (R).",
      "Re-binned Valorous Stance to Instant and Tournament Grounds to Land.",
      "Note: Tournament Grounds has BRW identity in EDH but is fully playable in 40-card RW Knights."
    ],
    "cards": [
      {
        "name": "Syr Ginger, the Meal Ender",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Knight of Doves",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Rimrock Knight // Boulder Rush",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Realm-Scorcher Hellkite",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Worthy Knight",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Embereth Veteran",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Inspiring Veteran",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Giant Killer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Valorous Stance",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Rally for the Throne",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Shock",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Flame Slash",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Tournament Grounds",
        "count": 2,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Plains",
        "count": 7,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Mountain",
        "count": 7,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-woe-fae-budget",
    "pairId": "pair-3c-woe-budget",
    "name": "Wilds of Eldraine: Fae \u2014 Budget (UB)",
    "variant": "budget",
    "formatSize": 40,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "Themed 40 card duel decks. - budget version",
    "sourceDocUrl": "https://docs.google.com/document/d/18QkQbjnfVqKfriWzkYZ4ErDBFuRAnj_zb-MK1UyJOYI/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Cheap Faerie flyers protecting Spellstutter Sprite tempo plays.",
    "validationNotes": [
      "Replaced off-color Obscuring Aether (G) with Faerie Vandal (U).",
      "Re-binned Misleading Signpost from Creatures to Artifact. Exact 40 cards."
    ],
    "cards": [
      {
        "name": "Faerie Seer",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Hypnotic Sprite",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Spellstutter Sprite",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Faerie Miscreant",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Faerie Vandal",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Tishana's Tidebinder",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Misleading Signpost",
        "count": 3,
        "role": "spell",
        "cardType": "artifact"
      },
      {
        "name": "Sleep",
        "count": 3,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Negate",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Fractured Sanity",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Island",
        "count": 6,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Swamp",
        "count": 6,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-woe-knights-budget",
    "pairId": "pair-3c-woe-budget",
    "name": "Wilds of Eldraine: Knights \u2014 Budget (WR)",
    "variant": "budget",
    "formatSize": 40,
    "colors": [
      "W",
      "R"
    ],
    "colorIdentity": "RW",
    "sourceDocTitle": "Themed 40 card duel decks. - budget version",
    "sourceDocUrl": "https://docs.google.com/document/d/18QkQbjnfVqKfriWzkYZ4ErDBFuRAnj_zb-MK1UyJOYI/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Low-curve Boros Knights with combat tricks and Adventure removal.",
    "validationNotes": [
      "Replaced off-color Training Grounds (U) with Venerable Knight (W).",
      "Replaced token Kithkin Soldier with Youthful Knight (W).",
      "Re-binned Resolute Strike to Instant and Giant Killer to Creature (Adventure). Exact 40 cards."
    ],
    "cards": [
      {
        "name": "Embereth Paladin",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Knight of Doves",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Embereth Shieldbreaker",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Inspiring Veteran",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Venerable Knight",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Youthful Knight",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Giant Killer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Resolute Strike",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Shock",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Rally for the Throne",
        "count": 3,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Plains",
        "count": 6,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Mountain",
        "count": 6,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-pair-4-gw-tokens-60",
    "pairId": "pair-4-duel-deck-2-60",
    "name": "Green-White Tokens & Go-Wide (60-Card)",
    "variant": "standard",
    "formatSize": 60,
    "colors": [
      "G",
      "W"
    ],
    "colorIdentity": "GW",
    "sourceDocTitle": "Duel deck 2",
    "sourceDocUrl": "https://docs.google.com/document/d/16_0HrivvHl4Y9ck5xGEkEjbRjM90GrA8X6Q1BRBOvWw/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Swarm the battlefield with Soldiers, Elves, and tokens, then scale them with Cathars' Crusade and Duelist's Heritage.",
    "validationNotes": [
      "Replaced off-color Abomination of Llanowar (BG) with Selesnya Evangel (GW).",
      "Replaced hallucinated Arahbo's Blessing with Mortal's Ardor (W).",
      "Re-binned Armored Ascension, Duelist's Heritage, and Cathars' Crusade to Enchantments."
    ],
    "cards": [
      {
        "name": "Selesnya Evangel",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Abzan Falconer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Elvish Mystic",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Abzan Kin-Guard",
        "count": 1,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Advance Scout",
        "count": 3,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Advocate of the Beast",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ainok Bond-Kin",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ajani's Comrade",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ambush Viper",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Anointer of Champions",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Mortal's Ardor",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Armored Ascension",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Giant Growth",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Raise the Alarm",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Duelist's Heritage",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Cathars' Crusade",
        "count": 2,
        "role": "spell",
        "cardType": "enchantment"
      },
      {
        "name": "Call of the Conclave",
        "count": 2,
        "role": "spell",
        "cardType": "sorcery"
      },
      {
        "name": "Plains",
        "count": 14,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Forest",
        "count": 12,
        "role": "land",
        "cardType": "land"
      }
    ]
  },
  {
    "id": "duel-pair-4-ub-control-60",
    "pairId": "pair-4-duel-deck-2-60",
    "name": "Blue-Black Control & Evasion (60-Card)",
    "variant": "standard",
    "formatSize": 60,
    "colors": [
      "U",
      "B"
    ],
    "colorIdentity": "UB",
    "sourceDocTitle": "Duel deck 2",
    "sourceDocUrl": "https://docs.google.com/document/d/16_0HrivvHl4Y9ck5xGEkEjbRjM90GrA8X6Q1BRBOvWw/edit?usp=drivesdk&ouid=113429895815031382226",
    "strategy": "Control the board with removal and counterspells, then close with flying and menace threats.",
    "validationNotes": [
      "Trimmed Abyssal Gatekeeper from illegal 5x down to 4x (+1x Go for the Throat).",
      "Replaced off-color Abomination of Gudul (BGU) with Gurmag Angler (B).",
      "Replaced off-color Abomination of Llanowar (BG) with Vampire Nighthawk (B).",
      "Replaced off-color Agent of Horizons (GU) with Baleful Strix (UB).",
      "Confirmed canonical DFC name: Aberrant Researcher // Perfected Form."
    ],
    "cards": [
      {
        "name": "Aberrant Researcher // Perfected Form",
        "count": 1,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Gurmag Angler",
        "count": 1,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Vampire Nighthawk",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Abyssal Gatekeeper",
        "count": 4,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Accursed Spirit",
        "count": 1,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Aether Theorist",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Aetherborn Marauder",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Baleful Strix",
        "count": 1,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Alley Strangler",
        "count": 1,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Blood Operative",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Dimir Spybug",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Dreamstealer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Ghostly Pilferer",
        "count": 2,
        "role": "spell",
        "cardType": "creature"
      },
      {
        "name": "Doom Blade",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Go for the Throat",
        "count": 1,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Counterspell",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Disallow",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Murder",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Mystic Confluence",
        "count": 2,
        "role": "spell",
        "cardType": "instant"
      },
      {
        "name": "Island",
        "count": 14,
        "role": "land",
        "cardType": "land"
      },
      {
        "name": "Swamp",
        "count": 12,
        "role": "land",
        "cardType": "land"
      }
    ]
  }
];

export const CLASSIC_DUEL_DECK_DRAFTS: ClassicDuelDeckDraft[] = [
  {
    id: "duel-decks-from-chaff",
    title: "Duel decks from chaff (WU Spirits & Auras / RB Aggro & Burn)",
    status: "draft-incomplete",
    sourceDocUrl:
      "https://docs.google.com/document/d/16ZqXYrDs60gdu6ePXosj4EOkgpt3c9mZKbi1Fw2G6zc/edit?usp=drivesdk&ouid=113429895815031382226",
    reason:
      "Source doc only lists partial outlines ('More enchantments and spirits' / 'Various burn spells'). Complete from physical inventory before promoting to CLASSIC_DUEL_DECKS.",
    seedCards: [
      "Accursed Spirit",
      "Aether Tunnel",
      "Aerial Modification",
      "Agent of Erebos",
      "Ahn-Crop Crasher",
      "Akoum Battlesinger",
      "Archetype of Aggression",
    ],
  },
  {
    id: "perplexity-rg-dragon-ramp",
    title: "Red/Green Dragon Ramp (40 nonlands, 0 lands)",
    status: "draft-incomplete",
    sourceDocUrl:
      "https://docs.google.com/document/d/13QFfIaORNDIL40_j0-_7qRh632dLwMnYTVolz2pjQQY/edit?usp=drivesdk&ouid=113429895815031382226",
    reason:
      "Overlaps Big Game Hunters in client/src/data/battleBoxDecks.json (Foe-Razer Regent, Icefall Regent, Savage Ventmaw). Raw list has 40 nonlands, zero lands, and off-color W/U cards (Arashin Sovereign, Hidden Dragonslayer, Gleam of Authority, Icefall Regent).",
    seedCards: [
      "Dragonlord Atarka",
      "Foe-Razer Regent",
      "Savage Ventmaw",
      "Den Protector",
      "Avatar of the Resolute",
      "Atarka Beastbreaker",
      "Explosive Vegetation",
      "Sarkhan's Triumph",
    ],
  },
  {
    id: "so-far-jabari-deep-think",
    title: "So far Jabari deck - perplexity deep think",
    status: "superseded",
    sourceDocUrl:
      "https://docs.google.com/document/d/18LS424S31eP5qS4rBnAVHNxbsjpk1P11GQzLlSXc-xA/edit?usp=drivesdk&ouid=113429895815031382226",
    reason:
      "Superseded by to-build-sidar-jabari-esper-knights in client/src/data/preconSwerveDecks.ts. Raw Drive doc contains illegal color identities for Esper WUB and typos (e.g. 'Haakon, Stromgald Scranton').",
  },
  {
    id: "olympic-commander-house-rules",
    title: "Olympic Commander (Respawn / Wildcat Multiplayer Variant)",
    status: "rules-variant",
    sourceDocUrl:
      "https://docs.google.com/document/d/1E6Bs2S6UqWNURwmkwif16WIpLkcoFxWfVyRQdb04oZE/edit?usp=drivesdk&ouid=113429895815031382226",
    reason:
      "Shared 2016 multiplayer house-rules doc with 13 achievements scoring table. Best modeled as a scenario/rules card rather than a decklist.",
  },
];