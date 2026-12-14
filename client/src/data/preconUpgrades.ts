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
  tabLabel?: string;
  title?: string;
  articleLinkLabel?: string;
  synergyNotes?: string[];
}

export interface PreconUpgradeOption {
  id: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  decision: "Buy for play" | "Wait" | "Skip" | "Story Swerve" | "2026 Tech";
  decisionSummary: string;
  totalBudgetLabel: string;
  articleSlug: string;
  articleLinkLabel: string;
  pairedPreconSlug?: string;
  pairedPreconName?: string;
  hasUpgradedList: boolean;
  swaps: PreconUpgradeSwap[];
  synergyNotes?: string[];
  sampleCoreTitle?: string;
  sampleCore?: string[];
}

interface PreconSwerveDefinition {
  id: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  decision: "Story Swerve" | "2026 Tech";
  decisionSummary: string;
  totalBudgetLabel: string;
  articleSlug: string;
  articleLinkLabel: string;
  targetSlugs: string[];
  pairedPrecons?: Record<string, { slug: string; name: string }>;
  swaps: PreconUpgradeSwap[];
  synergyNotes: string[];
  sampleCoreTitle?: string;
  sampleCore?: string[];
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
{"slug": "precon-trc-federation-fleet", "deckName": "Federation Fleet", "setCode": "TRC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Jeskai (W/U/R) ship & crew list: trim clunky top-end/situational spells for cheap draw, ramp, and Jeskai combat protection.", "totalBudgetLabel": "$2.20-$2.95 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Mystic Remora", "cut": "Captain Janeway, Endgame", "priceLabel": "$0.95-$1.20 nonfoil", "note": "Replaces a pricey situational legend with one of the cheapest repeatable draw engines in Jeskai."}, {"add": "Azorius Signet", "cut": "Malfunctioning Holodeck", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Swaps a slow utility piece for 2-mana ramp that smooths white-blue pips."}, {"add": "Boros Charm", "cut": "Chronomantic Escape", "priceLabel": "$0.50-$0.70 nonfoil", "note": "Protects the entire Federation fleet from board wipes or doubles a flagship's combat damage."}, {"add": "Izzet Signet", "cut": "On the Shoulders of Giants", "priceLabel": "$0.40-$0.60 nonfoil", "note": "Cuts an overcosted anthem for early blue-red mana fixing."}], "synergyNotes": ["Mystic Remora — fuels Jeskai tempo and keeps your hand full while deploying ships and crew.", "Boros Charm — blanks Wrath effects on your fleet or grants double strike for surprise commander lethals.", "Azorius Signet & Izzet Signet — fix all three Jeskai colors by turn 2 so Jean-Luc Picard, Luminary lands on curve."]},
{"slug": "precon-trc-klingon-fury", "deckName": "Klingon Fury", "setCode": "TRC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Mardu (W/B/R) combat list: sharpen Worf's early pressure with instant-speed removal, card draw, and Rakdos ramp.", "totalBudgetLabel": "$1.65-$2.15 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Lightning Bolt", "cut": "Kor, Cause of Vengeance", "priceLabel": "$0.45-$0.60 nonfoil", "note": "Trades a clunky high-MV attacker for 1-mana instant reach and creature removal."}, {"add": "Bedevil", "cut": "The Sword of Kahless", "priceLabel": "$0.45-$0.55 nonfoil", "note": "Replaces a slow equipment with unconditional instant removal for creatures, artifacts, or planeswalkers."}, {"add": "Read the Bones", "cut": "Rite of Ascension", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Adds scry-2 draw-2 to prevent Mardu from running out of gas after early combat."}, {"add": "Rakdos Signet", "cut": "Cha'DIch Investigator", "priceLabel": "$0.40-$0.55 nonfoil", "note": "Swaps a low-impact body for 2-mana color fixing toward Worf, Defiant Commander."}], "synergyNotes": ["Bedevil — answers problematic blockers, mana rocks, and planeswalkers at instant speed.", "Read the Bones — digs 4 cards deep so Klingon aggro never stalls in the midgame.", "Rakdos Signet — accelerates Worf onto the board a turn earlier while fixing black and red."]},
{"slug": "precon-trc-landing-party", "deckName": "Landing Party", "setCode": "TRC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Bant (G/W/U) away-team list: replace fragile/redundant pieces with Swords to Plowshares, Eternal Witness recursion, and board protection.", "totalBudgetLabel": "$2.25-$2.85 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Swords to Plowshares", "cut": "Path to Exile", "priceLabel": "$0.55-$0.75 nonfoil", "note": "Upgrades removal so opponents don't get a free basic land ramp."}, {"add": "Eternal Witness", "cut": "Lt. Arex, Ever-Adapting", "priceLabel": "$0.55-$0.70 nonfoil", "note": "Replaces a narrow utility creature with unconditional graveyard recursion for any card."}, {"add": "Shalai, Voice of Plenty", "cut": "Giant Space Amoeba", "priceLabel": "$0.75-$0.90 nonfoil", "note": "Cuts a vanilla beatstick for team-wide hexproof and a +1/+1 counter sink."}, {"add": "Three Visits", "cut": "Balance of Terror", "priceLabel": "$1.40-$1.80 nonfoil", "note": "Swaps an off-plan sorcery for 2-mana untapped Forest ramp across Bant."}], "synergyNotes": ["Eternal Witness — buys back key away-team spells, wipes, or lands to keep Bant grinding.", "Shalai, Voice of Plenty — shields Commander Spock and your board from targeted removal.", "Three Visits — fetches dual Forests untapped on turn 2 to accelerate Commander Spock."]},
{"slug": "precon-trc-we-are-the-borg", "deckName": "We Are the Borg", "setCode": "TRC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Esper (W/U/B) Borg Collective: drop clunky high-cost artifacts for Esper copy engines, cheap protection, and card velocity.", "totalBudgetLabel": "$2.10-$2.75 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Mirage Mirror", "cut": "Door of Destinies", "priceLabel": "$0.60-$0.80 nonfoil", "note": "Turns 2 mana into a copy of your best Borg creature or artifact every turn."}, {"add": "Dimir Signet", "cut": "Korok, Liberated Rage", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Replaces an off-synergy slot with reliable 2-mana blue-black fixing."}, {"add": "Orzhov Signet", "cut": "Battle of Wolf 359", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Trims a situational saga for early white-black mana acceleration."}, {"add": "Fellwar Stone", "cut": "The Immortal Sun", "priceLabel": "$0.80-$1.05 nonfoil", "note": "Cuts a 6-mana tax rock for a 2-mana Esper fixer that speeds up The Borg Queen."}], "synergyNotes": ["Mirage Mirror — clones your strongest Borg threat or utility artifact at instant speed.", "Dimir Signet & Orzhov Signet — keep Esper mana smooth so The Borg Queen lands reliably on turn 4.", "Fellwar Stone — lowers the curve significantly compared to 6-mana top-end rocks."]},
{"slug": "borg-cube-zero-dollar-collective", "deckName": "Borg Cube Zero-Dollar Collective", "setCode": "TRK", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Orzhov (W/B) Artifact Aristocrats: tighten the sacrifice loop with Altar of Dementia, blink protection, and graveyard hate.", "totalBudgetLabel": "$2.15-$2.80 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Altar of Dementia", "cut": "Dark Ritual", "priceLabel": "$0.85-$1.10 nonfoil", "note": "Swaps one-shot burst mana for a free repeatable sac outlet that pairs with Blood Artist and Teysa Karlov."}, {"add": "Basilisk Collar", "cut": "Read the Bones", "priceLabel": "$0.55-$0.70 nonfoil", "note": "Equips onto Drone tokens or Sun Titan for cheap deathtouch blockers and lifelink stabilization."}, {"add": "Eldrazi Displacer", "cut": "In the Pale Moonlight", "priceLabel": "$0.45-$0.60 nonfoil", "note": "Provides repeatable blink protection and ETB reuse for Solemn Simulacrum and Loran."}, {"add": "Despark", "cut": "Split Up", "priceLabel": "$0.30-$0.40 nonfoil", "note": "Upgrades conditional sorcery removal to 2-mana instant exile for MV 4+ threats."}], "synergyNotes": ["Altar of Dementia — gives Borg Cube a zero-mana sacrifice outlet for Blood Artist and Pitiless Plunderer loops.", "Eldrazi Displacer — blinks ETB artifact/drone makers at instant speed to dodge targeted removal.", "Despark — answers opposing commanders and haymakers cleanly for 2 mana."]},
{"slug": "star-trek-zero-cut-picard-commander", "deckName": "Star Trek Zero-Cut · Captain Jean-Luc Picard", "setCode": "TRK", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Mono-White (W) Picard Commander: trim 4 of the 51 basic Plains for core white ramp, removal, and commander protection.", "totalBudgetLabel": "$2.15-$2.85 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Sol Ring", "cut": "Plains", "priceLabel": "$0.75-$0.95 nonfoil", "note": "Cuts 1 of 51 Plains for the format's premier 1-mana acceleration."}, {"add": "Swords to Plowshares", "cut": "Plains", "priceLabel": "$0.55-$0.75 nonfoil", "note": "Cuts 1 of 51 Plains for 1-mana instant exile removal."}, {"add": "Mother of Runes", "cut": "Plains", "priceLabel": "$0.45-$0.60 nonfoil", "note": "Cuts 1 of 51 Plains for repeatable protection for Captain Jean-Luc Picard."}, {"add": "Wayfarer's Bauble", "cut": "Plains", "priceLabel": "$0.40-$0.55 nonfoil", "note": "Cuts 1 of 51 Plains for budget colorless ramp that still thins basics."}], "synergyNotes": ["Mother of Runes — keeps Captain Jean-Luc Picard safe from targeted removal and lets attackers slip past blockers.", "Sol Ring & Wayfarer's Bauble — turn excess land slots into real early-game mana advantage.", "Swords to Plowshares — gives mono-white a clean 1-mana answer to any opposing threat."]},
{"slug": "precon-msc-doom-prevails", "deckName": "Doom Prevails", "setCode": "MSC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Grixis (U/B/R) Doctor Doom: replace slow mana rocks and narrow removal with instant Grixis interaction and shroud protection.", "totalBudgetLabel": "$2.35-$3.05 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Lightning Greaves", "cut": "Swiftfoot Boots", "priceLabel": "$1.10-$1.40 nonfoil", "note": "Upgrades equip cost from 1 to 0 so Doctor Doom gets haste and shroud the turn he lands."}, {"add": "Feed the Swarm", "cut": "Terminate", "priceLabel": "$0.35-$0.50 nonfoil", "note": "Gives Grixis rare enchantment removal alongside creature destruction."}, {"add": "Dimir Signet", "cut": "Patchwork Banner", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Cuts a 3-mana tribal rock for 2-mana blue-black fixing."}, {"add": "Negate", "cut": "Stilt-Man, Towering Terror", "priceLabel": "$0.45-$0.65 nonfoil", "note": "Replaces a low-impact body with 2-mana protection against board wipes."}], "synergyNotes": ["Lightning Greaves — protects Doctor Doom, King of Latveria for 0 equip mana.", "Feed the Swarm — gives Grixis an answer to problematic enchantments.", "Negate — shields Doom's board from opposing sweeps and combo turns."]},
{"slug": "precon-msc-the-fantastic-four", "deckName": "The Fantastic Four", "setCode": "MSC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "4-Color Non-Black (W/U/R/G) Fantastic Four: smooth 4-color mana and add cheap team protection plus instant removal.", "totalBudgetLabel": "$2.05-$2.75 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Swords to Plowshares", "cut": "Nova Flame", "priceLabel": "$0.55-$0.75 nonfoil", "note": "Swaps situational burn for 1-mana unconditional creature exile."}, {"add": "Boros Charm", "cut": "Cosmic Crucible", "priceLabel": "$0.50-$0.70 nonfoil", "note": "Protects the entire Fantastic Four squad with instant indestructibility."}, {"add": "Nature's Lore", "cut": "Alicia Masters, Skilled Sculptor", "priceLabel": "$1.10-$1.40 nonfoil", "note": "Fixes 4-color non-black mana by fetching untapped dual Forests on turn 2."}, {"add": "Beast Within", "cut": "Flame On!", "priceLabel": "$0.75-$1.00 nonfoil", "note": "Adds flexible 3-mana instant removal for any problematic permanent."}], "synergyNotes": ["Boros Charm — keeps Invisible Woman, Mister Fantastic, The Thing, and Human Torch alive through wipes.", "Nature's Lore — stabilizes a demanding 4-color mana base with untapped land drops.", "Swords to Plowshares & Beast Within — give the team unconditional instant interaction."]},
{"slug": "precon-fic-revival-trance-final-fantasy-vi", "deckName": "Revival Trance (FINAL FANTASY VI)", "setCode": "FIC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Mardu (W/B/R) Terra Reanimator: cut clunky slots for haste/protection, Mardu removal, and graveyard-friendly draw.", "totalBudgetLabel": "$2.25-$2.95 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Lightning Greaves", "cut": "Sabin, Master Monk", "priceLabel": "$1.10-$1.40 nonfoil", "note": "Gives Terra, Herald of Hope immediate haste and shroud for combat triggers."}, {"add": "Faithless Looting", "cut": "Umaro, Raging Yeti", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Fuels Terra's graveyard reanimation targets while smoothing early draws."}, {"add": "Despark", "cut": "Plains", "priceLabel": "$0.30-$0.40 nonfoil", "note": "Trades an extra basic for 2-mana instant exile against big threats."}, {"add": "Buried Alive", "cut": "Mountain", "priceLabel": "$0.85-$1.10 nonfoil", "note": "Replaces an extra basic with a 3-mana tutor that loads 3 reanimation targets for Terra."}], "synergyNotes": ["Faithless Looting & Buried Alive — bin high-impact creatures for Terra, Herald of Hope to reanimate on attack.", "Lightning Greaves — lets Terra swing immediately on entry with shroud protection.", "Despark — clears opposing commanders and haymakers at instant speed."]},
{"slug": "precon-otc-most-wanted", "deckName": "Most Wanted", "setCode": "OTC", "radarDate": "December 13, 2026", "articleSlug": "groq-commander-precon-upgrades-2026-12-13", "tabLabel": "Groq Tune · Dec 13", "title": "Groq Precon Upgrade Tune (Dec 13, 2026)", "articleLinkLabel": "Read Groq Precon Upgrade Report", "decision": "Buy for play", "decisionSummary": "Mardu (W/B/R) Olivia Outlaws: tighten combat mana and outlaw velocity with cheap removal, ramp, and burst mana.", "totalBudgetLabel": "$1.80-$2.40 nonfoil", "hasUpgradedList": true, "swaps": [{"add": "Swords to Plowshares", "cut": "Heliod's Intervention", "priceLabel": "$0.55-$0.75 nonfoil", "note": "Replaces a mana-hungry X spell with 1-mana instant removal to clear blockers for Olivia."}, {"add": "Talisman of Conviction", "cut": "Plains", "priceLabel": "$0.50-$0.70 nonfoil", "note": "Cuts an extra basic for 2-mana red-white acceleration."}, {"add": "Dark Ritual", "cut": "Mountain", "priceLabel": "$0.40-$0.50 nonfoil", "note": "Provides explosive turn-2/3 outlaw deployment alongside Olivia's Treasure engine."}, {"add": "Despark", "cut": "Hex", "priceLabel": "$0.35-$0.45 nonfoil", "note": "Swaps a 6-mana sorcery requiring 6 targets for 2-mana instant exile."}], "synergyNotes": ["Swords to Plowshares & Despark — clear flyers and blockers cheaply so Olivia, Opulent Outlaw connects.", "Dark Ritual — enables explosive early outlaw turns that snowball Treasure tokens.", "Talisman of Conviction — smooths Mardu pips without slowing down turn-2 plays."]}
];

const STORY_SWERVE_AND_2026_TECH_OPTIONS: PreconSwerveDefinition[] = [
  {
    id: "swerve-a-relic-forged-vanguard",
    tabLabel: "Swerve A: Relic-Forged Vanguard",
    eyebrow: "Story-Driven Swerve · Dec 12, 2026",
    title: "Swerve A: Relic-Forged Vanguard (Wade into Battle × Forged in Stone)",
    decision: "Story Swerve",
    decisionSummary:
      "Fuse Kalemne's Boros experience-counter aggression with Nahiri's Stoneforge equipment arsenal so every 5+ CMC titan or living weapon immediately turns into a Voltron threat.",
    totalBudgetLabel: "Precon Mashup Swerve",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read Story-Driven Swerves Guide",
    targetSlugs: [
      "precon-cm2-wade-into-battle",
      "precon-c15-wade-into-battle",
      "precon-c14-forged-in-stone",
    ],
    pairedPrecons: {
      "precon-cm2-wade-into-battle": {
        slug: "precon-c14-forged-in-stone",
        name: "Forged In Stone (C14)",
      },
      "precon-c15-wade-into-battle": {
        slug: "precon-c14-forged-in-stone",
        name: "Forged In Stone (C14)",
      },
      "precon-c14-forged-in-stone": {
        slug: "precon-cm2-wade-into-battle",
        name: "Wade into Battle (C15 / CM2)",
      },
    },
    swaps: [
      {
        add: "Nahiri, the Lithomancer",
        cut: "Orim's Thunder",
        priceLabel: "From Forged In Stone",
        note: "Provides free Kor tokens, recursive equipment cheating, and a must-answer planeswalker engine.",
      },
      {
        add: "Masterwork of Ingenuity",
        cut: "Desperate Stand",
        priceLabel: "From Forged In Stone",
        note: "Copies the best equipment on the battlefield for 1 mana to scale double-strike damage.",
      },
      {
        add: "Stoneforge Mystic",
        cut: "Boros Cluestone",
        priceLabel: "Upgrade Staple",
        note: "Tutors high-impact equipment like Sword of Vengeance or Argentum Armor at instant speed.",
      },
      {
        add: "Gisela, Blade of Goldnight",
        cut: "Herald of the Host",
        priceLabel: "From Wade into Battle",
        note: "Triggers Kalemne's experience counters while doubling all equipment-boosted combat damage.",
      },
    ],
    synergyNotes: [
      "Kalemne, Disciple of Iroas loves cheap equipment that turns double strike into lethal commander damage while 5+ mana angels and giants build experience counters.",
      "Nahiri's Stoneforge package (Masterwork of Ingenuity, Argentum Armor, Sword of Vengeance) solves Boros's late-game card quality gap.",
    ],
  },
  {
    id: "swerve-b-the-aether-paradox",
    tabLabel: "Swerve B: The Aether Paradox",
    eyebrow: "Story-Driven Swerve · Edge of Eternities Tech",
    title: "Swerve B: The Aether Paradox (Entropic Uprising × Exquisite Invention + EoE)",
    decision: "Story Swerve",
    decisionSummary:
      "Collide Yidris cascade chaos with Saheeli's Izzet artifact-discount engine and Edge of Eternities Warp/Station tech for explosive multi-spell turns.",
    totalBudgetLabel: "4-Color Cascade + Warp",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read Story-Driven Swerves Guide",
    targetSlugs: [
      "precon-c16-entropic-uprising",
      "precon-c18-exquisite-invention",
    ],
    pairedPrecons: {
      "precon-c16-entropic-uprising": {
        slug: "precon-c18-exquisite-invention",
        name: "Exquisite Invention (C18)",
      },
      "precon-c18-exquisite-invention": {
        slug: "precon-c16-entropic-uprising",
        name: "Entropic Uprising (C16)",
      },
    },
    swaps: [
      {
        add: "Saheeli, the Gifted",
        cut: "Inquisitor Exarch",
        priceLabel: "From Exquisite Invention",
        note: "Turns Servo/Thopter boards into massive cost reductions for cascade haymakers and X-spells.",
      },
      {
        add: "Etherium-Horn Sorcerer",
        cut: "Whirler Rogue",
        priceLabel: "Cascade Artifact Engine",
        note: "Repeatable artifact cascade threat that bridges both Entropic Uprising and Exquisite Invention.",
      },
      {
        add: "Extinguisher Battleship (EoE)",
        cut: "Bosh, Iron Golem",
        priceLabel: "Edge of Eternities Tech",
        note: "Spacecraft Station payoff that clears boards on entry and converts spare tokens into Station charge.",
      },
      {
        add: "Starfield Vocalist (EoE)",
        cut: "Spelltwine",
        priceLabel: "Edge of Eternities Warp",
        note: "Warp lets you cast it early for value, then recast from exile later to trigger Yidris cascade twice.",
      },
    ],
    synergyNotes: [
      "Casting Warp cards from exile counts as casting spells, letting Yidris trigger cascade on both the Warp turn and the later full cast.",
      "Saheeli's artifact count discount pays for high-mana Spacecraft Station threats while still keeping cascade CMC high.",
    ],
    sampleCoreTitle: "The Aether Paradox — 25-Card Sample Core",
    sampleCore: [
      "1 Yidris, Maelstrom Wielder",
      "1 Saheeli, the Gifted",
      "1 Brudiclad, Telchor Engineer",
      "1 Etherium-Horn Sorcerer",
      "1 Shardless Agent",
      "1 Bloodbraid Elf",
      "1 Maelstrom Wanderer",
      "1 Thopter Spy Network",
      "1 Vedalken Humiliator",
      "1 Sai, Master Thopterist",
      "1 Loyal Apprentice",
      "1 Starfield Vocalist",
      "1 Extinguisher Battleship",
      "1 The Seriema",
      "1 Tannuk, Steadfast Second",
      "1 Chromatic Lantern",
      "1 Commander's Sphere",
      "1 Sol Ring",
      "1 Fellwar Stone",
      "1 Saheeli's Directive",
      "1 Bituminous Blast",
      "1 Chaos Warp",
      "1 Treasure Cruise",
      "1 Whir of Invention",
      "1 Academy Ruins",
    ],
  },
  {
    id: "swerve-c-trojan-horse-politics",
    tabLabel: "Swerve C: Trojan Horse Politics",
    eyebrow: "Story-Driven Swerve · Dec 12, 2026",
    title: "Swerve C: Trojan Horse Politics (Stalwart Unity × Swell the Host)",
    decision: "Story Swerve",
    decisionSummary:
      "Weaponize Kynaios and Tiro's group-hug ramp by grafting Ezuri's Simic experience-counter token swarm underneath a friendly political shell.",
    totalBudgetLabel: "4-Color Politics + Tokens",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read Story-Driven Swerves Guide",
    targetSlugs: [
      "precon-c16-stalwart-unity",
      "precon-c15-swell-the-host",
    ],
    pairedPrecons: {
      "precon-c16-stalwart-unity": {
        slug: "precon-c15-swell-the-host",
        name: "Swell the Host (C15)",
      },
      "precon-c15-swell-the-host": {
        slug: "precon-c16-stalwart-unity",
        name: "Stalwart Unity (C16)",
      },
    },
    swaps: [
      {
        add: "Ezuri, Claw of Progress",
        cut: "Ludevic, Necro-Alchemist",
        priceLabel: "From Swell the Host",
        note: "Turns every 2-power political utility creature and token into permanent +1/+1 counter scaling.",
      },
      {
        add: "Arachnogenesis",
        cut: "Reverse the Sands",
        priceLabel: "From Swell the Host",
        note: "Punishes opponents who swing into your group-hug board by generating an army of 1/2 Spiders.",
      },
      {
        add: "Chasm Skulker",
        cut: "Hoofprints of the Stag",
        priceLabel: "From Swell the Host",
        note: "Scales off Kynaios and Tiro's extra card draw and explodes into Squid tokens if answered.",
      },
      {
        add: "Tempt with Discovery",
        cut: "Orzhov Advokist",
        priceLabel: "From Stalwart Unity",
        note: "Accelerates mana while keeping the table focused on each other until Ezuri closes the game.",
      },
    ],
    synergyNotes: [
      "Kynaios and Tiro buy you table goodwill and land drops while Ezuri quietly stacks experience counters from token makers and 2-power utility creatures.",
      "Once opponents tap out fighting each other, Ezuri converts a single token burst into lethal combat damage.",
    ],
  },
  {
    id: "tech-2026-draconic-domination",
    tabLabel: "2026 Tech: Omen, Behold & Lander",
    eyebrow: "2026 Tech Modernization · Tarkir + Edge of Eternities",
    title: "2026 Tech: Omen, Behold & Lander Tokens (Draconic Domination)",
    decision: "2026 Tech",
    decisionSummary:
      "Modernize The Ur-Dragon's 5-color manabase and curve using Tarkir: Dragonstorm's Omen & Behold triggers alongside Edge of Eternities Lander token ramp.",
    totalBudgetLabel: "2026 Dragon Curve Fix",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read 2026 Tech Guide",
    targetSlugs: ["precon-c17-draconic-domination"],
    swaps: [
      {
        add: "Scavenger Regent (Tarkir: Dragonstorm)",
        cut: "Crucible of Fire",
        priceLabel: "2026 Omen Tech",
        note: "Omen gives an early interactive spell or modal utility, then shuffles back in to be cast later as a Dragon.",
      },
      {
        add: "Maelstrom of the Spirit Dragon (TDM)",
        cut: "Haven of the Spirit Dragon",
        priceLabel: "2026 Behold Tech",
        note: "Upgrades five-color Dragon mana and tutors key Dragons without forcing awkward tapped-land turns.",
      },
      {
        add: "Sami's Curiosity (Edge of Eternities)",
        cut: "Cultivate",
        priceLabel: "2026 Lander Token Tech",
        note: "Creates Lander tokens that crack for tapped basic lands at instant speed, fixing 5-color Dragon pips cleanly.",
      },
    ],
    synergyNotes: [
      "Behold rewards revealing a Dragon in hand or controlling one on board—effortless in a Ur-Dragon shell.",
      "Lander tokens bank mana fixing on the battlefield so you can hold up interaction and still hit 5-color Dragon curves.",
    ],
  },
  {
    id: "tech-2026-bant-to-orzhov-enchantress-blight",
    tabLabel: "2026 Tech: Enchantress & Blight",
    eyebrow: "2026 Tech Modernization · Lorwyn Eclipsed",
    title: "2026 Tech: Bant-to-Orzhov Enchantress & Blight (Call the Spirits × Adaptive Enchantment)",
    decision: "2026 Tech",
    decisionSummary:
      "Bridge Estrid's Bant aura-untap engine with Daxos's Orzhov constellation grind and Lorwyn Eclipsed Blight (-1/-1 counter) tech.",
    totalBudgetLabel: "2026 Constellation + Blight",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read 2026 Tech Guide",
    targetSlugs: [
      "precon-c15-call-the-spirits",
      "precon-c18-adaptive-enchantment",
    ],
    pairedPrecons: {
      "precon-c15-call-the-spirits": {
        slug: "precon-c18-adaptive-enchantment",
        name: "Adaptive Enchantment (C18)",
      },
      "precon-c18-adaptive-enchantment": {
        slug: "precon-c15-call-the-spirits",
        name: "Call the Spirits (C15)",
      },
    },
    swaps: [
      {
        add: "Mesa Enchantress",
        cut: "Vow of Duty",
        priceLabel: "Enchantress Bridge",
        note: "Keeps cards flowing whenever Daxos or Estrid chains low-cost enchantments.",
      },
      {
        add: "Eidolon of Blossoms",
        cut: "Unflinching Courage",
        priceLabel: "From Adaptive Enchantment",
        note: "Turns every enchantment and Spirit token into immediate card draw.",
      },
      {
        add: "Auntie's Sentence (Lorwyn Eclipsed)",
        cut: "Cage of Hands",
        priceLabel: "2026 Blight Tech",
        note: "Applies Lorwyn Eclipsed Blight (-1/-1 counters) as repeatable enchantment-based board control.",
      },
    ],
    synergyNotes: [
      "Combining Orzhov's enchantment-recursion pieces with Bant's aura/untap engines creates resilient mid-game card advantage.",
      "Lorwyn Eclipsed Blight counters shrink opposing threats while triggering constellation and enchantment-cast payoffs.",
    ],
  },
  {
    id: "tech-2026-power-hungry-blight-assimilate",
    tabLabel: "2026 Tech: Blight & Assimilate",
    eyebrow: "2026 Tech Modernization · Lorwyn Eclipsed & Star Trek",
    title: "2026 Tech: Blight & Star Trek Assimilate (Power Hungry)",
    decision: "2026 Tech",
    decisionSummary:
      "Supercharge Prossh's Kobold sacrifice engine with Lorwyn Eclipsed Blight (-1/-1 counters) and Star Trek's Assimilate mechanic.",
    totalBudgetLabel: "2026 Jund Sacrifice Tech",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read 2026 Tech Guide",
    targetSlugs: ["precon-c13-power-hungry"],
    swaps: [
      {
        add: "Blighted Aristocrat (Lorwyn Eclipsed)",
        cut: "Terra Ravager",
        priceLabel: "2026 Blight Tech",
        note: "Converts Prossh's 0/1 Kobold fodder into -1/-1 Blight counters across opposing creatures.",
      },
      {
        add: "Borg Assimilation Matrix (Star Trek)",
        cut: "Fissure Vent",
        priceLabel: "2026 Assimilate Tech",
        note: "Turns sacrificed tokens and dying creatures into Assimilate value triggers that steal or convert opponent resources.",
      },
      {
        add: "Goblin Bombardment",
        cut: "Tooth and Claw",
        priceLabel: "Sacrifice Outlet Upgrade",
        note: "Free instant-speed sacrifice outlet that pairs with Prossh and Blight triggers.",
      },
    ],
    synergyNotes: [
      "Prossh generates up to six Kobold tokens on cast, fueling both Lorwyn Eclipsed Blight sacrifices and Star Trek Assimilate thresholds.",
      "Spreading -1/-1 counters turns combat-irrelevant chump blockers into board wipes.",
    ],
  },
  {
    id: "tech-2026-peer-through-time-prepare-beam",
    tabLabel: "2026 Tech: Prepare & Beam Me Up",
    eyebrow: "2026 Tech Modernization · Reality Fracture & Star Trek",
    title: "2026 Tech: Prepare & Beam Me Up (Peer Through Time)",
    decision: "2026 Tech",
    decisionSummary:
      "Pair Teferi's mono-blue planeswalker untap engine with Reality Fracture's Prepare mechanic and Star Trek's Beam Me Up blink/redeploy tech.",
    totalBudgetLabel: "2026 Mono-Blue Tech",
    articleSlug: "story-driven-precon-swerves-2026-tech",
    articleLinkLabel: "Read 2026 Tech Guide",
    targetSlugs: ["precon-c14-peer-through-time"],
    swaps: [
      {
        add: "Temporal Strategist (Reality Fracture)",
        cut: "Hoverguard Sweepers",
        priceLabel: "2026 Prepare Tech",
        note: "Prepare lets you stage high-impact instants/sorceries while holding up Teferi mana.",
      },
      {
        add: "Beam Me Up (Star Trek)",
        cut: "Domineering Will",
        priceLabel: "2026 Star Trek Tech",
        note: "Resets high-value ETB creatures and protects key artifacts or planeswalker blockers at instant speed.",
      },
      {
        add: "The Chain Veil",
        cut: "Telling Time",
        priceLabel: "Teferi Combo Staple",
        note: "Doubles Teferi, Temporal Archmage loyalty activations alongside mana rocks.",
      },
    ],
    synergyNotes: [
      "Teferi's -1 untaps four permanents, effortlessly paying for Prepare staging costs and instant-speed Beam Me Up protection.",
      "Combines cleanly with the Secrets of Strixhaven Nauctis watch once Feb 5, 2027 supply arrives.",
    ],
  },
  {
  id: "swerve-email550-most-wanted-juri",
tabLabel: "Email-550 Swerve · Juri Treasures",
eyebrow: "Zero-Spend Collection Swerve · Most Wanted",
title: "Email-550 Swerve: Juri, Master of the Revue (Most Wanted)",
decision: "Story Swerve",
decisionSummary:
"Pivot Most Wanted into a Rakdos Treasure & Goblin sacrifice-fling deck using Juri, Master of the Revue, Experimental Confectioner, and Rundvelt Hordemaster from your updated ManaBox CSV.",
totalBudgetLabel: "$0 (Owned Collection)",
articleSlug: "groq-commander-precon-upgrades-2026-12-13",
articleLinkLabel: "Read Commander Swerve Notes",
targetSlugs: ["precon-otc-most-wanted"],
swaps: [
{
add: "Juri, Master of the Revue",
cut: "Olivia, Opulent Outlaw (or flex slot)",
priceLabel: "$0 owned (CMR)",
note: "Turns every sacrificed Treasure, Food, or Goblin into +1/+1 counters and lethal fling damage.",
},
{
add: "Experimental Confectioner",
cut: "Discreet Retreat",
priceLabel: "$0 owned (WOE)",
note: "Generates Rat tokens whenever you sacrifice Food, fueling both Juri and aristocrat drains.",
},
{
add: "Rundvelt Hordemaster",
cut: "Deadly Dispute (extra flex)",
priceLabel: "$0 owned (DMU)",
note: "Exiles playable top-deck Goblins whenever a Goblin dies in sacrifice loops.",
},
],
synergyNotes: [
"Every Treasure cracked from Most Wanted's outlaw core triggers Juri's counter growth automatically.",
"Pairs cleanly with Toggo, Goblin Weaponsmith and Goblin Blast-Runner already in your ManaBox CSV.",
],
},
{
id: "swerve-email550-revival-trance-prophet",
tabLabel: "Email-550 Upgrade · Twilight Prophet",
eyebrow: "Zero-Spend Collection Upgrade · Revival Trance",
title: "Email-550 Upgrade: Twilight Prophet & Asymmetric Board Control",
decision: "Story Swerve",
decisionSummary:
"Slot Twilight Prophet and Slaughter the Strong from your newly appended Rivals of Ixalan pulls straight into Revival Trance for draw, drain, and low-power-friendly wipes.",
totalBudgetLabel: "$0 (Owned Collection)",
articleSlug: "groq-commander-precon-upgrades-2026-12-13",
articleLinkLabel: "Read Commander Swerve Notes",
targetSlugs: ["precon-fic-revival-trance-final-fantasy-vi"],
swaps: [
{
add: "Twilight Prophet",
cut: "Gau, Feral Youth",
priceLabel: "$0 owned (RIX)",
note: "Ascend turns every upkeep into free card advantage and table-wide life drain.",
},
{
add: "Slaughter the Strong",
cut: "Umaro, Raging Yeti",
priceLabel: "$0 owned (RIX)",
note: "Clears opposing go-tall boards while sparing Terra's low-power recursion targets.",
},
],
synergyNotes: [
"Revival Trance hits City's Blessing effortlessly through Mardu tokens, artifacts, and reanimated creatures.",
"Slaughter the Strong leaves your key utility creatures intact while resetting stalled multiplayer boards.",
],
},
];

export function getPreconUpgradeRadar(
  slugOrId: string | undefined
): PreconUpgradeRadarEntry | undefined {
  if (!slugOrId) return undefined;
  const key = slugOrId.trim().toLowerCase();
  return PRECON_UPGRADE_RADAR_ENTRIES.find((item) => item.slug === key);
}

export function getPreconUpgradeOptions(
  slugOrId: string | undefined
): PreconUpgradeOption[] {
  if (!slugOrId) return [];
  const key = slugOrId.trim().toLowerCase();
  const options: PreconUpgradeOption[] = [];

  const radar = getPreconUpgradeRadar(key);
  if (radar) {
    options.push({
      id: radar.tabLabel ? "groq-tune-dec-13" : "dec-12-radar",
      tabLabel: radar.tabLabel ?? "Dec 12 Radar",
      eyebrow: `Precon Upgrade Desk · ${radar.radarDate}`,
      title: radar.title ?? "Daily Precon Upgrade Radar (Dec 12, 2026)",
      decision: radar.decision,
      decisionSummary: radar.decisionSummary,
      totalBudgetLabel: radar.totalBudgetLabel,
      articleSlug: radar.articleSlug,
      articleLinkLabel: radar.articleLinkLabel ?? "Read Dec 12 Radar Report",
      hasUpgradedList: radar.hasUpgradedList,
      swaps: radar.swaps,
      synergyNotes: radar.synergyNotes,
    });
  }

  for (const swerve of STORY_SWERVE_AND_2026_TECH_OPTIONS) {
    if (swerve.targetSlugs.includes(key)) {
      const paired = swerve.pairedPrecons?.[key];
      options.push({
        id: swerve.id,
        tabLabel: swerve.tabLabel,
        eyebrow: swerve.eyebrow,
        title: swerve.title,
        decision: swerve.decision,
        decisionSummary: swerve.decisionSummary,
        totalBudgetLabel: swerve.totalBudgetLabel,
        articleSlug: swerve.articleSlug,
        articleLinkLabel: swerve.articleLinkLabel,
        pairedPreconSlug: paired?.slug,
        pairedPreconName: paired?.name,
        hasUpgradedList: swerve.swaps.length > 0,
        swaps: swerve.swaps,
        synergyNotes: swerve.synergyNotes,
        sampleCoreTitle: swerve.sampleCoreTitle,
        sampleCore: swerve.sampleCore,
      });
    }
  }

  return options;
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
