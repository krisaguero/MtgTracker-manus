export type MtgColor = "W" | "U" | "B" | "R" | "G";

export type CardRole = "spell" | "land";

export interface PeriodDeckCard {
  name: string;
  count: number;
  role: CardRole;
}

export interface RivalDeckLink {
  label: string;
  path: string;
}

export interface PeriodBattleBoxDeck {
  id: string;
  name: string;
  colors: MtgColor[];
  colorIdentity: string;
  rpgClass: string;
  /** "Makes It Hum" — RPG Supercharge synergy */
  rpgSupercharge: string;
  rareSeasoning: string;
  rivalDecks: RivalDeckLink[];
  /** Must sum to exactly 60 cards (36 spells + 24 lands) */
  cards: PeriodDeckCard[];
}

export interface PeriodBattleBox {
  id: string;
  title: string;
  sets: string[];
  drawerId: string;
  blogSlug: string;
  boosterMemory: string;
  rareSeasoning: string;
  decks: PeriodBattleBoxDeck[];
}

export const PERIOD_BATTLE_BOXES: PeriodBattleBox[] = [
  {
    id: "khans-of-tarkir",
    title: "Khans of Tarkir — Five Banners Over the Steppe",
    sets: ["KTK", "FRF", "DTK"],
    drawerId: "Drawer B-01 · KTK",
    blogSlug: "khans-tarkir-battle-box",
    boosterMemory:
      "Cracking KTK packs for fetchlands, finding stacks of clan charms, gain-lands, and morphs.",
    rareSeasoning:
      "1-2x Wedge Khans, Ascendancies, or Siege Rhinos tucked into the binder to season the common/uncommon clan cores.",
    decks: [
      {
        id: "abzan-scales-endurance",
        name: "Abzan — Scales of the Endurance",
        colors: ["W", "B", "G"],
        colorIdentity: "WBG",
        rpgClass: "Paladin Shield-Wall",
        rpgSupercharge:
          "Outlast lords (Ainok Bond-Kin, Abzan Falconer, Abzan Battle Priest) turn every +1/+1 counter into first strike, flying, and lifelink across the whole wall.",
        rareSeasoning: "1x Siege Rhino or 1x Anafenza, the Foremost",
        rivalDecks: [
          { label: "Growing Pains", path: "/duel-battle-box" },
          {
            label: "mono-white-lifegain-sunbond-heroic",
            path: "/battle-box/mono-white-lifegain-sunbond-heroic",
          },
        ],
        cards: [
          { name: "Ainok Bond-Kin", count: 4, role: "spell" },
          { name: "Abzan Falconer", count: 4, role: "spell" },
          { name: "Abzan Battle Priest", count: 3, role: "spell" },
          { name: "Disowned Ancestor", count: 3, role: "spell" },
          { name: "Salt Road Patrol", count: 4, role: "spell" },
          { name: "Armament Corps", count: 3, role: "spell" },
          { name: "Chief of the Scale", count: 3, role: "spell" },
          { name: "Feat of Resistance", count: 4, role: "spell" },
          { name: "Kill Shot", count: 4, role: "spell" },
          { name: "Abzan Charm", count: 2, role: "spell" },
          { name: "Abzan Banner", count: 2, role: "spell" },
          { name: "Sandsteppe Citadel", count: 4, role: "land" },
          { name: "Scoured Barrens", count: 3, role: "land" },
          { name: "Blossoming Sands", count: 3, role: "land" },
          { name: "Jungle Hollow", count: 2, role: "land" },
          { name: "Plains", count: 5, role: "land" },
          { name: "Forest", count: 4, role: "land" },
          { name: "Swamp", count: 3, role: "land" },
        ],
      },
      {
        id: "jeskai-eye-whirlwind",
        name: "Jeskai — Eye of the Whirlwind",
        colors: ["U", "R", "W"],
        colorIdentity: "URW",
        rpgClass: "Spellblade Monk",
        rpgSupercharge:
          "Prowess triggers paired with Defiant Strike and Force Away let monks punch above their weight while cycling into fresh tempo spells.",
        rareSeasoning: "1x Mantis Rider or 1x Jeskai Ascendancy",
        rivalDecks: [
          { label: "Spell-Fu", path: "/duel-battle-box" },
          { label: "azorius-control", path: "/battle-box/azorius-control" },
        ],
        cards: [
          { name: "Jeskai Student", count: 4, role: "spell" },
          { name: "Seeker of the Way", count: 4, role: "spell" },
          { name: "Jeskai Windscout", count: 4, role: "spell" },
          { name: "Mystic of the Hidden Way", count: 3, role: "spell" },
          { name: "Warden of the Eye", count: 3, role: "spell" },
          { name: "Defiant Strike", count: 4, role: "spell" },
          { name: "Force Away", count: 4, role: "spell" },
          { name: "Winterflame", count: 4, role: "spell" },
          { name: "Jeskai Charm", count: 3, role: "spell" },
          { name: "Jeskai Banner", count: 3, role: "spell" },
          { name: "Mystic Monastery", count: 4, role: "land" },
          { name: "Tranquil Cove", count: 3, role: "land" },
          { name: "Swiftwater Cliffs", count: 3, role: "land" },
          { name: "Wind-Scarred Crag", count: 2, role: "land" },
          { name: "Island", count: 4, role: "land" },
          { name: "Plains", count: 4, role: "land" },
          { name: "Mountain", count: 4, role: "land" },
        ],
      },
      {
        id: "mardu-thunder-wing",
        name: "Mardu — Thunder of the Wing",
        colors: ["R", "W", "B"],
        colorIdentity: "RWB",
        rpgClass: "Warband Siege Party",
        rpgSupercharge:
          "Raid triggers on Mardu Skullhunter and Mardu Hordechief plus Hordeling Outburst tokens turn Chief of the Edge and Ride Down into relentless combat math.",
        rareSeasoning: "1x Butcher of the Horde or 1x Crackling Doom",
        rivalDecks: [
          {
            label: "theros-boros-soldiers",
            path: "/battle-box/theros-boros-soldiers",
          },
          {
            label: "goblin-cavalcade",
            path: "/battle-box/goblin-cavalcade",
          },
        ],
        cards: [
          { name: "Mardu Hateblade", count: 4, role: "spell" },
          { name: "Firehoof Cavalry", count: 4, role: "spell" },
          { name: "Mardu Skullhunter", count: 4, role: "spell" },
          { name: "Mardu Hordechief", count: 4, role: "spell" },
          { name: "Ponyback Brigade", count: 3, role: "spell" },
          { name: "Mardu Roughrider", count: 3, role: "spell" },
          { name: "Chief of the Edge", count: 3, role: "spell" },
          { name: "Hordeling Outburst", count: 4, role: "spell" },
          { name: "Ride Down", count: 4, role: "spell" },
          { name: "Mardu Charm", count: 3, role: "spell" },
          { name: "Nomad Outpost", count: 4, role: "land" },
          { name: "Bloodfell Caves", count: 3, role: "land" },
          { name: "Scoured Barrens", count: 3, role: "land" },
          { name: "Wind-Scarred Crag", count: 2, role: "land" },
          { name: "Mountain", count: 5, role: "land" },
          { name: "Swamp", count: 4, role: "land" },
          { name: "Plains", count: 3, role: "land" },
        ],
      },
    ],
  },
  {
    id: "invasion-block",
    title: "Invasion / Planeshift / Apocalypse — The Split-Card War",
    sets: ["INV", "PLS", "APC"],
    drawerId: "Drawer A-04 · INV-PLS-APC",
    blogSlug: "invasion-block-battle-box",
    boosterMemory:
      "Nostalgic 2000-2001 multicolor pack cracking, split cards, kicker blowouts, and enemy-color wedges.",
    rareSeasoning:
      "Classic Invasion-block rares like Pernicious Deed, Mystic Snake, or Lightning Angel to punctuate the split-card skirmishes.",
    decks: [
      {
        id: "weatherlight-coalition",
        name: "Weatherlight Coalition",
        colors: ["W", "U", "R"],
        colorIdentity: "WUR",
        rpgClass: "Skyship Party",
        rpgSupercharge:
          "Flexible split cards (Fire // Ice, Night // Day) and kicked Dismantling Blow / Orim's Thunder give the skyship crew an answer at every mana curve.",
        rareSeasoning: "1x Lightning Angel or 1x Gerrard Capashen",
        rivalDecks: [],
        cards: [
          { name: "Goblin Legionnaire", count: 4, role: "spell" },
          { name: "Coalition Honor Guard", count: 4, role: "spell" },
          { name: "Razorfin Hunter", count: 4, role: "spell" },
          { name: "Fire // Ice", count: 4, role: "spell" },
          { name: "Jilt", count: 4, role: "spell" },
          { name: "Orim's Thunder", count: 4, role: "spell" },
          { name: "Night // Day", count: 4, role: "spell" },
          { name: "Power Armor", count: 4, role: "spell" },
          { name: "Dismantling Blow", count: 4, role: "spell" },
          { name: "Coastal Tower", count: 4, role: "land" },
          { name: "Shivan Reef", count: 4, role: "land" },
          { name: "Battlefield Forge", count: 4, role: "land" },
          { name: "Island", count: 4, role: "land" },
          { name: "Mountain", count: 4, role: "land" },
          { name: "Plains", count: 4, role: "land" },
        ],
      },
      {
        id: "gaea-domain-volvers",
        name: "Gaea's Domain & Volvers",
        colors: ["G", "U", "B"],
        colorIdentity: "GUB",
        rpgClass: "Wilds & Shapeshifter",
        rpgSupercharge:
          "Harrow accelerates into full Domain for Tribal Flames and Allied Strategies while Anavolver stacks dual-kicker keywords.",
        rareSeasoning: "1x Mystic Snake or 1x Spiritmonger",
        rivalDecks: [
          {
            label: "deck-green-blue-black-ipa",
            path: "/battle-box/deckbox/deck-green-blue-black-ipa",
          },
          {
            label: "deck-kavu-pauper",
            path: "/battle-box/deckbox/deck-kavu-pauper",
          },
        ],
        cards: [
          { name: "Anavolver", count: 4, role: "spell" },
          { name: "Ebony Treefolk", count: 4, role: "spell" },
          { name: "Quicksilver Dagger", count: 4, role: "spell" },
          { name: "Tribal Flames", count: 4, role: "spell" },
          { name: "Harrow", count: 4, role: "spell" },
          { name: "Consume Strength", count: 4, role: "spell" },
          { name: "Recoil", count: 4, role: "spell" },
          { name: "Kavu Titan", count: 4, role: "spell" },
          { name: "Allied Strategies", count: 4, role: "spell" },
          { name: "Llanowar Wastes", count: 4, role: "land" },
          { name: "Yavimaya Coast", count: 4, role: "land" },
          { name: "Salt Marsh", count: 4, role: "land" },
          { name: "Forest", count: 5, role: "land" },
          { name: "Island", count: 4, role: "land" },
          { name: "Swamp", count: 3, role: "land" },
        ],
      },
      {
        id: "yawgmoth-invasion",
        name: "Yawgmoth's Invasion",
        colors: ["U", "B", "R"],
        colorIdentity: "UBR",
        rpgClass: "Siege Necromancer",
        rpgSupercharge:
          "Bouncing threats with Recoil into Ravenous Rats discard and chaining Flametongue Kavu with Lava Zombie creates ruthless 2-for-1 attrition.",
        rareSeasoning: "1x Tsabo's Decree or 1x Crosis, the Purger",
        rivalDecks: [
          {
            label: "deck-black-grave-delrach-sac",
            path: "/battle-box/deckbox/deck-black-grave-delrach-sac",
          },
          {
            label: "deck-the-slivers-modified-precon",
            path: "/battle-box/deckbox/deck-the-slivers-modified-precon",
          },
        ],
        cards: [
          { name: "Flametongue Kavu", count: 4, role: "spell" },
          { name: "Phyrexian Rager", count: 4, role: "spell" },
          { name: "Terminate", count: 4, role: "spell" },
          { name: "Recoil", count: 4, role: "spell" },
          { name: "Spite // Malice", count: 4, role: "spell" },
          { name: "Urborg Emissary", count: 4, role: "spell" },
          { name: "Ravenous Rats", count: 4, role: "spell" },
          { name: "Lava Zombie", count: 4, role: "spell" },
          { name: "Undermine", count: 4, role: "spell" },
          { name: "Urborg Volcano", count: 4, role: "land" },
          { name: "Sulfurous Springs", count: 4, role: "land" },
          { name: "Salt Marsh", count: 4, role: "land" },
          { name: "Swamp", count: 5, role: "land" },
          { name: "Mountain", count: 4, role: "land" },
          { name: "Island", count: 3, role: "land" },
        ],
      },
    ],
  },
  {
    id: "magic-origins",
    title: "Magic Origins — The Spark Ignites",
    sets: ["ORI"],
    drawerId: "Drawer C-02 · ORI",
    blogSlug: "magic-origins-battle-box",
    boosterMemory:
      "Cracking an Origins box, hunting Hangarback Walker and Jace, and stacking piles of Topan Freeblade and Thopter Engineer.",
    rareSeasoning:
      "1x Hangarback Walker or 1x Kytheon, Hero of Akros / Pia and Kiran Nalaar as the signature Origin spark.",
    decks: [
      {
        id: "bant-renown-paladins",
        name: "Bant Renown Paladins",
        colors: ["G", "W"],
        colorIdentity: "GW",
        rpgClass: "Paladin Party",
        rpgSupercharge:
          "Enshrouding Mist and Mighty Leap force Topan Freeblade and Citadel Castellan through early blockers to lock in permanent Renown counters.",
        rareSeasoning: "1x Kytheon, Hero of Akros or 1x Managorger Hydra",
        rivalDecks: [
          {
            label: "theros-boros-soldiers",
            path: "/battle-box/theros-boros-soldiers",
          },
        ],
        cards: [
          { name: "Topan Freeblade", count: 4, role: "spell" },
          { name: "Citadel Castellan", count: 4, role: "spell" },
          { name: "Anointer of Champions", count: 4, role: "spell" },
          { name: "Undercity Troll", count: 4, role: "spell" },
          { name: "Rhox Maulers", count: 4, role: "spell" },
          { name: "Enshrouding Mist", count: 4, role: "spell" },
          { name: "Suppression Bonds", count: 4, role: "spell" },
          { name: "Mighty Leap", count: 4, role: "spell" },
          { name: "Wild Instincts", count: 4, role: "spell" },
          { name: "Evolving Wilds", count: 4, role: "land" },
          { name: "Plains", count: 10, role: "land" },
          { name: "Forest", count: 10, role: "land" },
        ],
      },
      {
        id: "kaladesh-thopter-workshop",
        name: "Kaladesh Thopter Workshop",
        colors: ["U", "R"],
        colorIdentity: "UR",
        rpgClass: "Artificer Tinker",
        rpgSupercharge:
          "Thopter Engineer gives an entire swarm of Whirler Rogue and Ghirapur Gearcrafter tokens haste while Chief of the Foundry pumps the airforce.",
        rareSeasoning: "1x Pia and Kiran Nalaar or 1x Hangarback Walker",
        rivalDecks: [
          {
            label: "star-trek-zero-cut-starfleet-command",
            path: "/deck-gallery/star-trek-zero-cut-starfleet-command",
          },
        ],
        cards: [
          { name: "Thopter Engineer", count: 4, role: "spell" },
          { name: "Whirler Rogue", count: 4, role: "spell" },
          { name: "Ghirapur Gearcrafter", count: 4, role: "spell" },
          { name: "Reclusive Artificer", count: 4, role: "spell" },
          { name: "Chief of the Foundry", count: 4, role: "spell" },
          { name: "Fiery Impulse", count: 4, role: "spell" },
          { name: "Artificer's Epiphany", count: 4, role: "spell" },
          { name: "Guardian Automaton", count: 4, role: "spell" },
          { name: "Bonded Construct", count: 4, role: "spell" },
          { name: "Evolving Wilds", count: 4, role: "land" },
          { name: "Island", count: 10, role: "land" },
          { name: "Mountain", count: 10, role: "land" },
        ],
      },
    ],
  },
  {
    id: "masters-25",
    title: "Masters 25 — 25th Anniversary Time Capsule",
    sets: ["A25"],
    drawerId: "Drawer D-01 · A25",
    blogSlug: "masters-25-battle-box",
    boosterMemory:
      "Cracking A25 packs for watermark nostalgia—Squadron Hawks, Man-o'-War, Unearth, and Horseshoe Crab.",
    rareSeasoning:
      "Iconic watermarked Masters 25 rares like Vendilion Clique, Phyrexian Obliterator, or Pernicious Deed as anniversary headliners.",
    decks: [
      {
        id: "azorius-blink-squads",
        name: "Azorius Blink & Squads",
        colors: ["W", "U"],
        colorIdentity: "WU",
        rpgClass: "Sky-Knight Patrol",
        rpgSupercharge:
          "Cloudshift and Whitemane Lion repeatedly reset Man-o'-War, Court Hussar, and Cloudblazer while Squadron Hawk keeps the hand stocked.",
        rareSeasoning: "1x Restoration Angel or 1x Vendilion Clique",
        rivalDecks: [
          { label: "azorius-control", path: "/battle-box/azorius-control" },
        ],
        cards: [
          { name: "Squadron Hawk", count: 4, role: "spell" },
          { name: "Whitemane Lion", count: 4, role: "spell" },
          { name: "Man-o'-War", count: 4, role: "spell" },
          { name: "Court Hussar", count: 4, role: "spell" },
          { name: "Cloudblazer", count: 4, role: "spell" },
          { name: "Cloudshift", count: 4, role: "spell" },
          { name: "Swords to Plowshares", count: 4, role: "spell" },
          { name: "Gods Willing", count: 4, role: "spell" },
          { name: "Phantasmal Bear", count: 4, role: "spell" },
          { name: "Evolving Wilds", count: 4, role: "land" },
          { name: "Plains", count: 10, role: "land" },
          { name: "Island", count: 10, role: "land" },
        ],
      },
      {
        id: "golgari-graveyard-feeders",
        name: "Golgari Graveyard & Feeders",
        colors: ["B", "G"],
        colorIdentity: "BG",
        rpgClass: "Tomb Delver",
        rpgSupercharge:
          "Cycling Krosan Tusker early and buying back Baloth Null or Zulaport Cutthroat with Unearth, Zombify, and Haunted Fengraf creates an endless graveyard loop.",
        rareSeasoning: "1x Living Death or 1x Vraska the Unseen",
        rivalDecks: [
          {
            label: "oldschool-zombie-tribal",
            path: "/battle-box/oldschool-zombie-tribal",
          },
          {
            label: "star-trek-zero-cut-borg-section-31",
            path: "/deck-gallery/star-trek-zero-cut-borg-section-31",
          },
        ],
        cards: [
          { name: "Arbor Elf", count: 4, role: "spell" },
          { name: "Krosan Tusker", count: 4, role: "spell" },
          { name: "Zulaport Cutthroat", count: 4, role: "spell" },
          { name: "Baloth Null", count: 4, role: "spell" },
          { name: "Unearth", count: 4, role: "spell" },
          { name: "Zombify", count: 4, role: "spell" },
          { name: "Ancient Stirrings", count: 4, role: "spell" },
          { name: "Vampire Lacerator", count: 4, role: "spell" },
          { name: "Plummet", count: 4, role: "spell" },
          { name: "Haunted Fengraf", count: 4, role: "land" },
          { name: "Swamp", count: 10, role: "land" },
          { name: "Forest", count: 10, role: "land" },
        ],
      },
    ],
  },
  {
    id: "wilds-of-eldraine",
    title: "Wilds of Eldraine — Storybook Roles & Adventures",
    sets: ["WOE"],
    drawerId: "Drawer E-03 · WOE",
    blogSlug: "wilds-of-eldraine-battle-box",
    boosterMemory:
      "Cracking WOE boosters for Enchanting Tales, Role tokens, and stacking Imodane's Recruiter and Hopeless Nightmare.",
    rareSeasoning:
      "1x Goddric, Cloaked Reveler or 1x Lord Skitter, Sewer King plus an Enchanting Tales guest card for storybook flair.",
    decks: [
      {
        id: "boros-heroic-celebration",
        name: "Boros Heroic Celebration",
        colors: ["R", "W"],
        colorIdentity: "RW",
        rpgClass: "Young Hero Party",
        rpgSupercharge:
          "Hopeful Vigil and Train Troops trigger Celebration on Armory Mice and Tattered Ratter before Imodane's Recruiter gives the whole board a hasty alpha strike.",
        rareSeasoning: "1x Goddric, Cloaked Reveler or 1x Heartflame Duelist (showcase)",
        rivalDecks: [
          {
            label: "theros-boros-soldiers",
            path: "/battle-box/theros-boros-soldiers",
          },
        ],
        cards: [
          { name: "Imodane's Recruiter // Train Troops", count: 4, role: "spell" },
          { name: "Heartflame Duelist", count: 4, role: "spell" },
          { name: "Harried Spearguard", count: 4, role: "spell" },
          { name: "Tattered Ratter", count: 4, role: "spell" },
          { name: "Torch the Tower", count: 4, role: "spell" },
          { name: "Hopeful Vigil", count: 4, role: "spell" },
          { name: "Archon's Glory", count: 4, role: "spell" },
          { name: "Armory Mice", count: 4, role: "spell" },
          { name: "Cut In", count: 4, role: "spell" },
          { name: "Evolving Wilds", count: 4, role: "land" },
          { name: "Plains", count: 10, role: "land" },
          { name: "Mountain", count: 10, role: "land" },
        ],
      },
      {
        id: "rakdos-wicked-rats",
        name: "Rakdos Wicked Rats & Bargain",
        colors: ["B", "R"],
        colorIdentity: "BR",
        rpgClass: "Sewer Rogue",
        rpgSupercharge:
          "Token rats and spent Hopeless Nightmares feed Bargain on Torch the Tower and Feed the Cauldron while Twisted Sewer-Witch turns every rat into a Wicked burn bomb.",
        rareSeasoning: "1x Lord Skitter, Sewer King or 1x Totentanz, Swarm Piper",
        rivalDecks: [
          {
            label: "star-trek-zero-cut-klingon-vanguard",
            path: "/deck-gallery/star-trek-zero-cut-klingon-vanguard",
          },
        ],
        cards: [
          { name: "Hopeless Nightmare", count: 4, role: "spell" },
          { name: "Tangled Colony", count: 4, role: "spell" },
          { name: "Twisted Sewer-Witch", count: 4, role: "spell" },
          { name: "Torch the Tower", count: 4, role: "spell" },
          { name: "Gumdrop Poisoner", count: 4, role: "spell" },
          { name: "Twisted Fealty", count: 4, role: "spell" },
          { name: "Rat Out", count: 4, role: "spell" },
          { name: "Mintstrosity", count: 4, role: "spell" },
          { name: "Feed the Cauldron", count: 4, role: "spell" },
          { name: "Evolving Wilds", count: 4, role: "land" },
          { name: "Swamp", count: 10, role: "land" },
          { name: "Mountain", count: 10, role: "land" },
        ],
      },
    ],
  },
{
id: "jank-tank-time-warp",
title: "The Jank Tank — Old-School Meets Wilds",
sets: ["INV", "A25", "WOE"],
drawerId: "Drawer F-01 · JANK-MIX",
blogSlug: "jank-tank-time-warp",
boosterMemory: "Cross-era bulk-box mashups pairing Invasion split cards and Masters 25 untap engines with Wilds of Eldraine Wicked Roles and Bargain triggers.",
rareSeasoning: "1x Niv-Mizzet, the Firemind or 1x Lord Skitter, Sewer King for cross-era jank.",
decks: [
{
id: "crab-dagger-pinger-shenanigans",
name: "Crab-Dagger Untap Machine",
colors: ["U", "R"],
colorIdentity: "UR",
rpgClass: "Clockwork Trickster",
rpgSupercharge: "Equipping Horseshoe Crab with Quicksilver Dagger lets you tap for a ping + draw and untap for {U} repeatedly, backed by Razorfin Hunter, Man-o'-War, and Soulbright Flamekin.",
rareSeasoning: "1x Niv-Mizzet, the Firemind or 1x Training Grounds",
rivalDecks: [
{ label: "deck-the-slivers-modified-precon", path: "/battle-box/deckbox/deck-the-slivers-modified-precon" },
],
cards: [
{ name: "Horseshoe Crab", count: 4, role: "spell" },
{ name: "Quicksilver Dagger", count: 4, role: "spell" },
{ name: "Razorfin Hunter", count: 4, role: "spell" },
{ name: "Man-o'-War", count: 4, role: "spell" },
{ name: "Torch the Tower", count: 4, role: "spell" },
{ name: "Artificer's Epiphany", count: 4, role: "spell" },
{ name: "Fire // Ice", count: 4, role: "spell" },
{ name: "Jilt", count: 4, role: "spell" },
{ name: "Soulbright Flamekin", count: 4, role: "spell" },
{ name: "Swiftwater Cliffs", count: 4, role: "land" },
{ name: "Island", count: 10, role: "land" },
{ name: "Mountain", count: 10, role: "land" },
],
},
{
id: "wicked-unearth-pits",
name: "Wicked Unearth & Rat-Trap",
colors: ["B", "R"],
colorIdentity: "BR",
rpgClass: "Chaos Alchemist",
rpgSupercharge: "Chaining Unearth on Phyrexian Rager and Rat tokens with Hopeless Nightmare, Twisted Fealty, and Twisted Sewer-Witch turns every sacrifice and Bargain trigger into Wicked drain.",
rareSeasoning: "1x Lord Skitter, Sewer King or 1x Alesha, Who Smiles at Death",
rivalDecks: [
{ label: "deck-black-shadow-rack", path: "/battle-box/deckbox/deck-black-shadow-rack" },
{ label: "deck-black-grave-delrach-sac", path: "/battle-box/deckbox/deck-black-grave-delrach-sac" },
],
cards: [
{ name: "Unearth", count: 4, role: "spell" },
{ name: "Phyrexian Rager", count: 4, role: "spell" },
{ name: "Flametongue Kavu", count: 4, role: "spell" },
{ name: "Hopeless Nightmare", count: 4, role: "spell" },
{ name: "Tangled Colony", count: 4, role: "spell" },
{ name: "Twisted Fealty", count: 4, role: "spell" },
{ name: "Terminate", count: 4, role: "spell" },
{ name: "Rat Out", count: 4, role: "spell" },
{ name: "Twisted Sewer-Witch", count: 4, role: "spell" },
{ name: "Bloodfell Caves", count: 4, role: "land" },
{ name: "Swamp", count: 10, role: "land" },
{ name: "Mountain", count: 10, role: "land" },
],
},
],
},
{
id: "clancey-remote-duel-box",
title: "Clancey Remote Care Package — Jank & Type 4",
sets: ["KTK", "ORI", "A25", "WOE"],
drawerId: "Mailer Box · CLANCEY-REMOTE",
blogSlug: "clancey-remote-duel-box",
boosterMemory: "Mailing duplicate 60-card bulk-rehab decks to Clancey for SpellTable webcam duels, Type 4 infinite-mana boss rushes, and Pai Gow micro-games.",
rareSeasoning: "1x Restoration Angel, 1x Siege Rhino, or 1x Atarka, World Render tucked into the mailer sleeve.",
decks: [
{
id: "riddle-cleric-bargain-squad",
name: "Riddle Cleric & Squadron Blink",
colors: ["W", "B"],
colorIdentity: "WB",
rpgClass: "Riddle Cleric",
rpgSupercharge: "Squadron Hawk refuels your hand while Whitemane Lion and Cloudshift blink Hopeful Vigil and Guardian Automaton for endless value and lifegain.",
rareSeasoning: "1x Kambal, Consul of Allocation or 1x Obzedat, Ghost Council",
rivalDecks: [
{ label: "azorius-control", path: "/battle-box/azorius-control" },
],
cards: [
{ name: "Squadron Hawk", count: 4, role: "spell" },
{ name: "Whitemane Lion", count: 4, role: "spell" },
{ name: "Cloudshift", count: 4, role: "spell" },
{ name: "Hopeful Vigil", count: 4, role: "spell" },
{ name: "Suppression Bonds", count: 4, role: "spell" },
{ name: "Orim's Thunder", count: 4, role: "spell" },
{ name: "Swords to Plowshares", count: 4, role: "spell" },
{ name: "Death Grasp", count: 4, role: "spell" },
{ name: "Guardian Automaton", count: 4, role: "spell" },
{ name: "Scoured Barrens", count: 4, role: "land" },
{ name: "Plains", count: 10, role: "land" },
{ name: "Swamp", count: 10, role: "land" },
],
},
{
id: "type-4-bulk-giants-stack",
name: "Type 4 / 60-Card Bulk Titans",
colors: ["R", "G"],
colorIdentity: "RG",
rpgClass: "Infinite-Mana Boss Rush",
rpgSupercharge: "Play as a normal 60-card Harrow ramp deck or flip into Type 4 (infinite mana, 1 spell per turn) where Krosan Tusker, Skysnare Spider, and Two-Headed Hunter slam immediately.",
rareSeasoning: "1x Atarka, World Render or 1x Ruric Thar, the Unbowed",
rivalDecks: [
{ label: "rg-eldrazi-ramp-stompy", path: "/battle-box/rg-eldrazi-ramp-stompy" },
{ label: "kavu-beastmaster", path: "/battle-box/kavu-beastmaster" },
],
cards: [
{ name: "Krosan Tusker", count: 4, role: "spell" },
{ name: "Skysnare Spider", count: 4, role: "spell" },
{ name: "Volcanic Rambler", count: 4, role: "spell" },
{ name: "Hamlet Glutton", count: 4, role: "spell" },
{ name: "Two-Headed Hunter", count: 4, role: "spell" },
{ name: "Kavu Titan", count: 4, role: "spell" },
{ name: "Harrow", count: 4, role: "spell" },
{ name: "Fierce Empath", count: 4, role: "spell" },
{ name: "Barrage of Boulders", count: 4, role: "spell" },
{ name: "Rugged Highlands", count: 4, role: "land" },
{ name: "Forest", count: 10, role: "land" },
{ name: "Mountain", count: 10, role: "land" },
],
},
],
},
{ id: "c17-brawlternative-oddballs", title: "C17 Brawl-ternative: Cats, Wizards & Oddball Rivals", sets: ["C17", "C14", "ORI", "TMP", "A25", "WOE"], drawerId: "Drawer G-01 · C17-ODDBALLS", blogSlug: "c17-brawlternative-oddballs", boosterMemory: "Keeping C17 Draconic Domination and Vampiric Bloodlust sealed on the shelf while turning the two opened C17 decks (Feline Ferocity and Arcane Wizardry) into 60-card Brawl-ternatives paired with two wacky cross-era tribal rivals from opened bulk.", rareSeasoning: "1x Arahbo, Roar of the World, 1x Inalla, Archmage Ritualist, 1x Dauthi Embrace, and 1x Lord Skitter, Sewer King — while The Ur-Dragon and Edgar Markov stay sealed.", decks: [ { id: "arahbo-cat-voltron", name: "Arahbo's Cat-Voltron", colors: ["G", "W"], colorIdentity: "GW", rpgClass: "Pride Pack-Leader", rpgSupercharge: "Makes it hum · engine cards: Arahbo, Roar of the World, Nazahn, Revered Bladesmith, Hammer of Nazahn, Leonin Shikari, and Qasali Slingers turn Feline Ferocity + Nahiri equipment bulk into armored lethal.", rareSeasoning: "1x Arahbo, Roar of the World or 1x Mirari's Wake from the opened Feline Ferocity shell", rivalDecks: [{ label: "bant-renown-paladins", path: "/battle-box/bant-renown-paladins" }], cards: [ { name: "Arahbo, Roar of the World", count: 1, role: "spell" }, { name: "Nazahn, Revered Bladesmith", count: 1, role: "spell" }, { name: "Balan, Wandering Knight", count: 2, role: "spell" }, { name: "Kemba, Kha Regent", count: 2, role: "spell" }, { name: "Leonin Shikari", count: 2, role: "spell" }, { name: "Fleecemane Lion", count: 4, role: "spell" }, { name: "Qasali Pridemage", count: 4, role: "spell" }, { name: "Qasali Slingers", count: 2, role: "spell" }, { name: "Hungry Lynx", count: 2, role: "spell" }, { name: "Hammer of Nazahn", count: 1, role: "spell" }, { name: "Sword of Vengeance", count: 2, role: "spell" }, { name: "Loxodon Warhammer", count: 2, role: "spell" }, { name: "Bonesplitter", count: 4, role: "spell" }, { name: "Swiftfoot Boots", count: 2, role: "spell" }, { name: "Condemn", count: 3, role: "spell" }, { name: "Cultivate", count: 2, role: "spell" }, { name: "Selesnya Sanctuary", count: 4, role: "land" }, { name: "Blossoming Sands", count: 4, role: "land" }, { name: "Plains", count: 8, role: "land" }, { name: "Forest", count: 8, role: "land" } ] }, { id: "inalla-etb-wizard-circus", name: "Inalla's ETB Wizard Circus", colors: ["U", "B", "R"], colorIdentity: "UBR", rpgClass: "Archmage Illusionist", rpgSupercharge: "Makes it hum · engine cards: Inalla, Archmage Ritualist, Azami, Lady of Scrolls, Sea Gate Oracle, Man-o'-War, and Bloodline Necromancer double every bounce and prowess trigger from Arcane Wizardry + Origins/M25 bulk.", rareSeasoning: "1x Inalla, Archmage Ritualist or 1x Kess, Dissident Mage from Arcane Wizardry", rivalDecks: [{ label: "azorius-blink-squads", path: "/battle-box/azorius-blink-squads" }], cards: [ { name: "Inalla, Archmage Ritualist", count: 1, role: "spell" }, { name: "Kess, Dissident Mage", count: 1, role: "spell" }, { name: "Azami, Lady of Scrolls", count: 2, role: "spell" }, { name: "Bloodline Necromancer", count: 2, role: "spell" }, { name: "Vindictive Lich", count: 2, role: "spell" }, { name: "Sea Gate Oracle", count: 4, role: "spell" }, { name: "Merchant of Secrets", count: 3, role: "spell" }, { name: "Man-o'-War", count: 4, role: "spell" }, { name: "Separatist Voidmage", count: 3, role: "spell" }, { name: "Mage-Ring Bully", count: 3, role: "spell" }, { name: "Fiery Impulse", count: 4, role: "spell" }, { name: "Terminate", count: 3, role: "spell" }, { name: "Read the Bones", count: 2, role: "spell" }, { name: "Izzet Chronarch", count: 2, role: "spell" }, { name: "Crumbling Necropolis", count: 4, role: "land" }, { name: "Swiftwater Cliffs", count: 3, role: "land" }, { name: "Dismal Backwater", count: 3, role: "land" }, { name: "Island", count: 6, role: "land" }, { name: "Swamp", count: 4, role: "land" }, { name: "Mountain", count: 4, role: "land" } ] }, { id: "dauthi-shadow-specter-discard", name: "Dauthi Shadow & Specter Discard", colors: ["B"], colorIdentity: "B", rpgClass: "Shadow Stalker", rpgSupercharge: "Makes it hum · engine cards: Dauthi Slayer, Dauthi Horror, Hypnotic Specter, Dark Ritual, and Megrim race overhead with unblockable Tempest shadow while shredding hands.", rareSeasoning: "1x Dauthi Embrace or 1x Bottomless Pit from the Tempest binder", rivalDecks: [{ label: "deck-black-shadow-rack", path: "/battle-box/deckbox/deck-black-shadow-rack" }], cards: [ { name: "Dauthi Slayer", count: 4, role: "spell" }, { name: "Dauthi Horror", count: 4, role: "spell" }, { name: "Dauthi Marauder", count: 4, role: "spell" }, { name: "Dauthi Jackal", count: 3, role: "spell" }, { name: "Hypnotic Specter", count: 4, role: "spell" }, { name: "Abyssal Specter", count: 3, role: "spell" }, { name: "Dark Ritual", count: 4, role: "spell" }, { name: "Duress", count: 4, role: "spell" }, { name: "Murder", count: 3, role: "spell" }, { name: "Megrim", count: 3, role: "spell" }, { name: "Haunted Fengraf", count: 4, role: "land" }, { name: "Swamp", count: 20, role: "land" } ] }, { id: "rats-food-bargain-aristocrats", name: "Rats, Food & Bargain Aristocrats", colors: ["B", "R"], colorIdentity: "BR", rpgClass: "Sewer Aristocrat", rpgSupercharge: "Makes it hum · engine cards: Tangled Colony, Twisted Sewer-Witch, Mintstrosity, Torch the Tower, and Sweettooth Witch turn Food, Rats, and Wicked Roles into Bargain drain.", rareSeasoning: "1x Lord Skitter, Sewer King or 1x Totentanz, Swarm Piper from Wilds of Eldraine", rivalDecks: [{ label: "rakdos-wicked-rats", path: "/battle-box/rakdos-wicked-rats" }], cards: [ { name: "Rat Out", count: 4, role: "spell" }, { name: "Tangled Colony", count: 4, role: "spell" }, { name: "Twisted Sewer-Witch", count: 4, role: "spell" }, { name: "Voracious Vermin", count: 4, role: "spell" }, { name: "Mintstrosity", count: 4, role: "spell" }, { name: "Sweettooth Witch", count: 4, role: "spell" }, { name: "Hopeless Nightmare", count: 4, role: "spell" }, { name: "Torch the Tower", count: 4, role: "spell" }, { name: "Gnawing Crescendo", count: 4, role: "spell" }, { name: "Bloodfell Caves", count: 4, role: "land" }, { name: "Evolving Wilds", count: 4, role: "land" }, { name: "Swamp", count: 10, role: "land" }, { name: "Mountain", count: 6, role: "land" } ] } ] },{ id: "format-hopper-gauntlet", title: "Format-Hopper Gauntlet: Vintage to Alt-Win", sets: ["3ED", "TMP", "ODY", "M15", "ORI", "KTK", "DGM", "RNA"], drawerId: "Drawer H-01 · FORMAT-HOPPER", blogSlug: "format-hopper-gauntlet-60-card", boosterMemory: "Pulling Vintage Dark Rituals, Premodern Oppositions, Modern Ensoul Scissors, 2015 Standard Jeskai Ascendancy, and Guildgate alt-win clones out of one time-hopping gauntlet box.", rareSeasoning: "1-2x Opposition, Ensoul Artifact / Hangarback Walker, Jeskai Ascendancy, Biovisionary, and Maze's End tucked into the gauntlet sleeves.", decks: [ { id: "ritual-smallpox-black-vise", name: "Turn-1 Ritual Smallpox & Black Vise", colors: ["B"], colorIdentity: "B", rpgClass: "Old-School Hexer", rpgSupercharge: "Makes it hum · engine cards: Dark Ritual, Hymn to Tourach, Smallpox, Black Vise, and The Rack punish full hands early and empty hands late while Duress and Sign in Blood keep the pressure locked.", rareSeasoning: "1x Yawgmoth's Will or 1x Phyrexian Negator from the Old-School binder", rivalDecks: [{ label: "deck-black-shadow-rack", path: "/battle-box/deckbox/deck-black-shadow-rack" }, { label: "dauthi-shadow-specter-discard", path: "/battle-box/dauthi-shadow-specter-discard" }], cards: [ { name: "Dark Ritual", count: 4, role: "spell" }, { name: "Hymn to Tourach", count: 4, role: "spell" }, { name: "Smallpox", count: 4, role: "spell" }, { name: "Black Vise", count: 4, role: "spell" }, { name: "The Rack", count: 4, role: "spell" }, { name: "Duress", count: 4, role: "spell" }, { name: "Sign in Blood", count: 4, role: "spell" }, { name: "Hypnotic Specter", count: 4, role: "spell" }, { name: "Chainer's Edict", count: 2, role: "spell" }, { name: "Consume Spirit", count: 2, role: "spell" }, { name: "Mishra's Factory", count: 4, role: "land" }, { name: "Swamp", count: 20, role: "land" } ] }, { id: "opposition-tapdown-prison", name: "Opposition & Tap-Down Prison", colors: ["G", "U"], colorIdentity: "GU", rpgClass: "Premodern Warden", rpgSupercharge: "Makes it hum · engine cards: Opposition, Chatter of the Squirrel, Llanowar Elves, Whirler Rogue, and Counterspell turn every token and mana dork into an Icy Manipulator that locks down lands and blockers.", rareSeasoning: "1x Opposition or 1x Deranged Hermit from the Premodern binder", rivalDecks: [{ label: "simic-evasive-tempo-midrange", path: "/battle-box/simic-evasive-tempo-midrange" }, { label: "azorius-control", path: "/battle-box/azorius-control" }], cards: [ { name: "Opposition", count: 4, role: "spell" }, { name: "Chatter of the Squirrel", count: 4, role: "spell" }, { name: "Llanowar Elves", count: 4, role: "spell" }, { name: "Whirler Rogue", count: 4, role: "spell" }, { name: "Counterspell", count: 4, role: "spell" }, { name: "Memory Lapse", count: 4, role: "spell" }, { name: "Birds of Paradise", count: 4, role: "spell" }, { name: "Acorn Harvest", count: 4, role: "spell" }, { name: "Fact or Fiction", count: 4, role: "spell" }, { name: "Yavimaya Coast", count: 4, role: "land" }, { name: "Forest", count: 10, role: "land" }, { name: "Island", count: 10, role: "land" } ] }, { id: "ensoul-scissors-scrapyard", name: "Ensoul Scissors & Trash-for-Treasure", colors: ["U", "R"], colorIdentity: "UR", rpgClass: "Scrapyard Artificer", rpgSupercharge: "Makes it hum · engine cards: Ensoul Artifact, Darksteel Citadel, Ornithopter, Shrapnel Blast, Thopter Spy Network, and Trash for Treasure turn zero-mana trinkets into indestructible 5/5 beaters and five-damage blasts.", rareSeasoning: "1x Hangarback Walker or 1x Pia and Kiran Nalaar from the Origins binder", rivalDecks: [{ label: "izzet-crab-dagger-ping", path: "/battle-box/izzet-crab-dagger-ping" }], cards: [ { name: "Ensoul Artifact", count: 4, role: "spell" }, { name: "Ornithopter", count: 4, role: "spell" }, { name: "Shrapnel Blast", count: 4, role: "spell" }, { name: "Thopter Spy Network", count: 4, role: "spell" }, { name: "Trash for Treasure", count: 4, role: "spell" }, { name: "Pia and Kiran Nalaar", count: 2, role: "spell" }, { name: "Springleaf Drum", count: 4, role: "spell" }, { name: "Chief of the Foundry", count: 4, role: "spell" }, { name: "Thirst for Knowledge", count: 4, role: "spell" }, { name: "Myr Enforcer", count: 2, role: "spell" }, { name: "Darksteel Citadel", count: 4, role: "land" }, { name: "Izzet Boilerworks", count: 4, role: "land" }, { name: "Island", count: 8, role: "land" }, { name: "Mountain", count: 8, role: "land" } ] }, { id: "jeskai-ascendancy-cantrip-storm", name: "Jeskai Ascendancy Cantrip Storm", colors: ["U", "R", "W"], colorIdentity: "URW", rpgClass: "Monastery Tempest", rpgSupercharge: "Makes it hum · engine cards: Jeskai Ascendancy, Monastery Swiftspear, Seeker of the Way, Treasure Cruise, and Opt chain prowess triggers, loot steps, and untaps into lethal bursts.", rareSeasoning: "1x Jeskai Ascendancy or 1x Dig Through Time from the Khans of Tarkir binder", rivalDecks: [{ label: "jeskai-prowess-tempo", path: "/battle-box/jeskai-prowess-tempo" }], cards: [ { name: "Jeskai Ascendancy", count: 4, role: "spell" }, { name: "Monastery Swiftspear", count: 4, role: "spell" }, { name: "Seeker of the Way", count: 4, role: "spell" }, { name: "Treasure Cruise", count: 4, role: "spell" }, { name: "Raise the Alarm", count: 4, role: "spell" }, { name: "Opt", count: 4, role: "spell" }, { name: "Lightning Strike", count: 4, role: "spell" }, { name: "Defiant Strike", count: 4, role: "spell" }, { name: "Hordeling Outburst", count: 4, role: "spell" }, { name: "Mystic Monastery", count: 4, role: "land" }, { name: "Swiftwater Cliffs", count: 4, role: "land" }, { name: "Plains", count: 5, role: "land" }, { name: "Island", count: 6, role: "land" }, { name: "Mountain", count: 5, role: "land" } ] }, { id: "biovisionary-clones-mazes-end", name: "Biovisionary Clones & Maze's End", colors: ["G", "U", "W", "R"], colorIdentity: "WURG", rpgClass: "Guildgate Architect", rpgSupercharge: "Makes it hum · engine cards: Biovisionary, Rite of Replication, Cackling Counterpart, Progenitor Mimic, Maze's End, and Circuitous Route race toward two completely different alternate win conditions at once.", rareSeasoning: "1x Biovisionary or 1x Maze's End from the Return to Ravnica block binder", rivalDecks: [{ label: "simic-evasive-tempo-midrange", path: "/battle-box/simic-evasive-tempo-midrange" }], cards: [ { name: "Biovisionary", count: 4, role: "spell" }, { name: "Rite of Replication", count: 4, role: "spell" }, { name: "Cackling Counterpart", count: 4, role: "spell" }, { name: "Progenitor Mimic", count: 2, role: "spell" }, { name: "Circuitous Route", count: 4, role: "spell" }, { name: "Explore", count: 4, role: "spell" }, { name: "Gatecreeper Vine", count: 4, role: "spell" }, { name: "Guild Summit", count: 4, role: "spell" }, { name: "Gates Ablaze", count: 3, role: "spell" }, { name: "Fog", count: 3, role: "spell" }, { name: "Maze's End", count: 2, role: "land" }, { name: "Azorius Guildgate", count: 1, role: "land" }, { name: "Simic Guildgate", count: 1, role: "land" }, { name: "Selesnya Guildgate", count: 1, role: "land" }, { name: "Izzet Guildgate", count: 1, role: "land" }, { name: "Gruul Guildgate", count: 1, role: "land" }, { name: "Boros Guildgate", count: 1, role: "land" }, { name: "Golgari Guildgate", count: 1, role: "land" }, { name: "Dimir Guildgate", count: 1, role: "land" }, { name: "Rakdos Guildgate", count: 1, role: "land" }, { name: "Orzhov Guildgate", count: 1, role: "land" }, { name: "Forest", count: 6, role: "land" }, { name: "Island", count: 6, role: "land" } ] } ] },
{ id: "groq-surplus-forge" , title: "Groq Surplus Forge: 10-Deck Automated Gauntlet", sets: ["C14", "CM2", "CMR", "MH2", "NEO", "KHM"], drawerId: "Drawer J-01 · GROQ-FORGE", blogSlug: "groq-surplus-forge-10-decks", boosterMemory: "Synthesized via Groq (openai/gpt-oss-120b) from the deck-gallery.json surplus pool and hand-tuned to strip off-color staples, fix LLM hallucinations (such as Swanfoot Boots), and lock every list to 36 spells + 24 lands = 60 cards (correcting 67-75 card drift).", rareSeasoning: "2x Brawlternative Shelf Picks (Teferi, Temporal Archmage & Ob Nixilis of the Black Oath) plus 8x 60-card Battle Box builds tuned from the deck-gallery.json surplus pool.", decks: [{ id: "teferis-clockwork-brawl",
  name: "Teferi's Clockwork Brawl", colors: ["U"], colorIdentity: "U", rpgClass: "Brawlternative Shelf Pick · Clockwork Archmage", rpgSupercharge: "Makes it hum · engine cards: Teferi, Temporal Archmage, Etherium Sculptor, Foundry Inspector, and Thirst for Knowledge discount artifact threats and untap mana rocks for explosive turns.", rareSeasoning: "1x Teferi, Temporal Archmage & 1x Myr Battlesphere from the Brawlternative shelf", rivalDecks: [{ label: "ob-nixiliss-dark-bargain", path: "/battle-box/ob-nixiliss-dark-bargain" }], cards: [{ name: "Teferi, Temporal Archmage", count: 2, role: "spell" }, { name: "Etherium Sculptor", count: 4, role: "spell" }, { name: "Foundry Inspector", count: 4, role: "spell" }, { name: "Palladium Myr", count: 4, role: "spell" }, { name: "Solemn Simulacrum", count: 2, role: "spell" }, { name: "Myr Battlesphere", count: 2, role: "spell" }, { name: "Steel Hellkite", count: 2, role: "spell" }, { name: "Thirst for Knowledge", count: 4, role: "spell" }, { name: "Thoughtcast", count: 4, role: "spell" }, { name: "Counterspell", count: 4, role: "spell" }, { name: "Into the Roil", count: 4, role: "spell" }, { name: "Seat of the Synod", count: 4, role: "land" }, { name: "Darksteel Citadel", count: 4, role: "land" }, { name: "Island", count: 16, role: "land" }] }, { id: "ob-nixiliss-dark-bargain", name: "Ob Nixilis's Dark Bargain", colors: ["B"], colorIdentity: "B", rpgClass: "Brawlternative Shelf Pick · Oathsworn Demon", rpgSupercharge: "Makes it hum · engine cards: Ob Nixilis of the Black Oath, Gray Merchant of Asphodel, Sign in Blood, and Whip of Erebos convert life into card advantage and massive devotion drains.", rareSeasoning: "1x Ob Nixilis of the Black Oath & 1x Whip of Erebos from the Brawlternative shelf", rivalDecks: [{ label: "teferis-clockwork-brawl", path: "/battle-box/teferis-clockwork-brawl" }], cards: [{ name: "Ob Nixilis of the Black Oath", count: 2, role: "spell" }, { name: "Gray Merchant of Asphodel", count: 4, role: "spell" }, { name: "Ravenous Chupacabra", count: 4, role: "spell" }, { name: "Vampire Nighthawk", count: 4, role: "spell" }, { name: "Phyrexian Rager", count: 4, role: "spell" }, { name: "Sign in Blood", count: 4, role: "spell" }, { name: "Read the Bones", count: 4, role: "spell" }, { name: "Go for the Throat", count: 4, role: "spell" }, { name: "Dead Weight", count: 4, role: "spell" }, { name: "Whip of Erebos", count: 2, role: "spell" }, { name: "Cabal Stronghold", count: 2, role: "land" }, { name: "Barren Moor", count: 4, role: "land" }, { name: "Swamp", count: 18, role: "land" }] }, { id: "goblin-artifact-shrapnel", name: "Goblin & Artifact Shrapnel", colors: ["R"], colorIdentity: "R", rpgClass: "Goblin Munitions Saboteur", rpgSupercharge: "Makes it hum · engine cards: Shrapnel Blast, Goblin Grenade, Kuldotha Rebirth, and Ichor Wellspring turn cheap goblins and artifact lands into 5-damage burn spells.", rareSeasoning: "1x Siege-Gang Commander & 1x Bosh, Iron Golem from the red artifact surplus", rivalDecks: [{ label: "azorius-blink-wall-guard", path: "/battle-box/azorius-blink-wall-guard" }], cards: [{ name: "Shrapnel Blast", count: 4, role: "spell" }, { name: "Goblin Grenade", count: 4, role: "spell" }, { name: "Kuldotha Rebirth", count: 4, role: "spell" }, { name: "Mogg Fanatic", count: 4, role: "spell" }, { name: "Goblin Instigator", count: 4, role: "spell" }, { name: "Goblin Matron", count: 4, role: "spell" }, { name: "Siege-Gang Commander", count: 2, role: "spell" }, { name: "Bosh, Iron Golem", count: 2, role: "spell" }, { name: "Ichor Wellspring", count: 4, role: "spell" }, { name: "Lightning Bolt", count: 4, role: "spell" }, { name: "Great Furnace", count: 4, role: "land" }, { name: "Darksteel Citadel", count: 4, role: "land" }, { name: "Mountain", count: 16, role: "land" }] }, { id: "simic-bounce-counter-surge", name: "Simic Bounce & Counter-Surge", colors: ["G", "U"], colorIdentity: "GU", rpgClass: "Simic Bio-Bouncer", rpgSupercharge: "Makes it hum · engine cards: Coiling Oracle, Mystic Snake, Frilled Mystic, and Shrieking Drake loop ETB counterspells and grow Experiment One every turn.", rareSeasoning: "1x Mystic Snake & 1x Frilled Mystic from the Simic surplus stack", rivalDecks: [{ label: "orzhov-aristocrat-tax", path: "/battle-box/orzhov-aristocrat-tax" }], cards: [{ name: "Coiling Oracle", count: 4, role: "spell" }, { name: "Mystic Snake", count: 4, role: "spell" }, { name: "Frilled Mystic", count: 4, role: "spell" }, { name: "Man-o'-War", count: 4, role: "spell" }, { name: "Shrieking Drake", count: 4, role: "spell" }, { name: "Mulldrifter", count: 4, role: "spell" }, { name: "Experiment One", count: 4, role: "spell" }, { name: "Simic Charm", count: 4, role: "spell" }, { name: "Growth Spiral", count: 4, role: "spell" }, { name: "Simic Growth Chamber", count: 4, role: "land" }, { name: "Thornwood Falls", count: 4, role: "land" }, { name: "Forest", count: 8, role: "land" }, { name: "Island", count: 8, role: "land" }] }, { id: "orzhov-aristocrat-tax", name: "Orzhov Aristocrat Tax", colors: ["W", "B"], colorIdentity: "WB", rpgClass: "Syndicate Debt-Collector", rpgSupercharge: "Makes it hum · engine cards: Cruel Celebrant, Zulaport Cutthroat, Teysa Karlov, and Lingering Souls double every death trigger while Tithe Taker taxes opposing interaction.", rareSeasoning: "1x Teysa Karlov & 1x Kaya's Wrath from the Orzhov surplus stack", rivalDecks: [{ label: "simic-bounce-counter-surge", path: "/battle-box/simic-bounce-counter-surge" }], cards: [{ name: "Cruel Celebrant", count: 4, role: "spell" }, { name: "Zulaport Cutthroat", count: 4, role: "spell" }, { name: "Doomed Traveler", count: 4, role: "spell" }, { name: "Tithe Taker", count: 4, role: "spell" }, { name: "Orzhov Enforcer", count: 4, role: "spell" }, { name: "Lingering Souls", count: 4, role: "spell" }, { name: "Mortify", count: 4, role: "spell" }, { name: "Kaya's Wrath", count: 2, role: "spell" }, { name: "Village Rites", count: 4, role: "spell" }, { name: "Teysa Karlov", count: 2, role: "spell" }, { name: "Orzhov Basilica", count: 4, role: "land" }, { name: "Scoured Barrens", count: 4, role: "land" }, { name: "Plains", count: 8, role: "land" }, { name: "Swamp", count: 8, role: "land" }] }, { id: "jund-kobold-blight-sacrifice", name: "Jund Kobold & Blight Sacrifice", colors: ["B", "R", "G"], colorIdentity: "BRG", rpgClass: "Kher Keep Sacrificer", rpgSupercharge: "Makes it hum · engine cards: Zero-mana Kobolds feed Mayhem Devil, Blood Artist, and Deadly Dispute for free sacrifice pings and explosive card velocity.", rareSeasoning: "1x Mayhem Devil & 1x Sprouting Thrinax from the Jund surplus stack", rivalDecks: [{ label: "selesnya-token-populate", path: "/battle-box/selesnya-token-populate" }], cards: [{ name: "Crimson Kobolds", count: 4, role: "spell" }, { name: "Crookshank Kobolds", count: 4, role: "spell" }, { name: "Kobolds of Kher Keep", count: 4, role: "spell" }, { name: "Mayhem Devil", count: 4, role: "spell" }, { name: "Blood Artist", count: 4, role: "spell" }, { name: "Sakura-Tribe Elder", count: 4, role: "spell" }, { name: "Sprouting Thrinax", count: 4, role: "spell" }, { name: "Terminate", count: 4, role: "spell" }, { name: "Deadly Dispute", count: 4, role: "spell" }, { name: "Savage Lands", count: 4, role: "land" }, { name: "Jund Panorama", count: 4, role: "land" }, { name: "Swamp", count: 6, role: "land" }, { name: "Mountain", count: 5, role: "land" }, { name: "Forest", count: 5, role: "land" }] }, { id: "azorius-blink-wall-guard", name: "Azorius Blink & Wall-Guard", colors: ["W", "U"], colorIdentity: "WU", rpgClass: "Defender Blink Tactician", rpgSupercharge: "Makes it hum · engine cards: Soulherder, Ephemerate, and Cloudshift flicker Wall of Omens, Mulldrifter, and Reflector Mage while High Alert turns every defender into an attacker.", rareSeasoning: "1x Soulherder & 1x High Alert from the Azorius surplus stack", rivalDecks: [{ label: "goblin-artifact-shrapnel", path: "/battle-box/goblin-artifact-shrapnel" }], cards: [{ name: "Wall of Omens", count: 4, role: "spell" }, { name: "Mnemonic Wall", count: 4, role: "spell" }, { name: "Soulherder", count: 4, role: "spell" }, { name: "Ephemerate", count: 4, role: "spell" }, { name: "Cloudshift", count: 4, role: "spell" }, { name: "Mulldrifter", count: 4, role: "spell" }, { name: "Reflector Mage", count: 4, role: "spell" }, { name: "High Alert", count: 4, role: "spell" }, { name: "Azorius Charm", count: 4, role: "spell" }, { name: "Azorius Chancery", count: 4, role: "land" }, { name: "Tranquil Cove", count: 4, role: "land" }, { name: "Plains", count: 8, role: "land" }, { name: "Island", count: 8, role: "land" }] }, { id: "gruul-kavu-rampage", name: "Gruul Kavu & Rampage", colors: ["R", "G"], colorIdentity: "RG", rpgClass: "Kavu Riot Charger", rpgSupercharge: "Makes it hum · engine cards: Flametongue Kavu, Horned Kavu, Bloodbraid Elf, and Rhythm of the Wild chain hasty cascade threats and Ghor-Clan Rampager combat tricks.", rareSeasoning: "1x Bloodbraid Elf & 1x Rhythm of the Wild from the Gruul surplus stack", rivalDecks: [{ label: "dimir-mill-grave-robber", path: "/battle-box/dimir-mill-grave-robber" }], cards: [{ name: "Flametongue Kavu", count: 4, role: "spell" }, { name: "Kavu Titan", count: 4, role: "spell" }, { name: "Horned Kavu", count: 4, role: "spell" }, { name: "Llanowar Elves", count: 4, role: "spell" }, { name: "Bloodbraid Elf", count: 4, role: "spell" }, { name: "Ghor-Clan Rampager", count: 4, role: "spell" }, { name: "Rhythm of the Wild", count: 4, role: "spell" }, { name: "Savage Twister", count: 4, role: "spell" }, { name: "Lightning Bolt", count: 4, role: "spell" }, { name: "Gruul Turf", count: 4, role: "land" }, { name: "Rugged Highlands", count: 4, role: "land" }, { name: "Mountain", count: 8, role: "land" }, { name: "Forest", count: 8, role: "land" }] }, { id: "dimir-mill-grave-robber", name: "Dimir Mill & Grave-Robber", colors: ["U", "B"], colorIdentity: "UB", rpgClass: "Crypt-Sifter Saboteur", rpgSupercharge: "Makes it hum · engine cards: Hedron Crab, Ruin Crab, and Glimpse the Unthinkable stock opposing graveyards to fuel Drown in the Loch, Lazav, and Animate Dead.", rareSeasoning: "1x Consuming Aberration & 1x Lazav, Dimir Mastermind from the Dimir surplus stack", rivalDecks: [{ label: "gruul-kavu-rampage", path: "/battle-box/gruul-kavu-rampage" }], cards: [{ name: "Hedron Crab", count: 4, role: "spell" }, { name: "Ruin Crab", count: 4, role: "spell" }, { name: "Glimpse the Unthinkable", count: 4, role: "spell" }, { name: "Mind Funeral", count: 2, role: "spell" }, { name: "Consuming Aberration", count: 2, role: "spell" }, { name: "Lazav, Dimir Mastermind", count: 2, role: "spell" }, { name: "Drown in the Loch", count: 4, role: "spell" }, { name: "Thought Scour", count: 4, role: "spell" }, { name: "Diabolic Servitude", count: 2, role: "spell" }, { name: "Animate Dead", count: 4, role: "spell" }, { name: "Baleful Strix", count: 4, role: "spell" }, { name: "Dimir Aqueduct", count: 4, role: "land" }, { name: "Dismal Backwater", count: 4, role: "land" }, { name: "Island", count: 8, role: "land" }, { name: "Swamp", count: 8, role: "land" }] }, { id: "selesnya-token-populate", name: "Selesnya Token Populate", colors: ["G", "W"], colorIdentity: "GW", rpgClass: "Conclave Populate Warden", rpgSupercharge: "Makes it hum · engine cards: Trostani, Selesnya's Voice, Rootborn Defenses, and Sundering Growth copy 5/5 Wurm and 3/3 Centaur tokens boosted by Intangible Virtue.", rareSeasoning: "1x Trostani, Selesnya's Voice & 1x Armada Wurm from the Selesnya surplus stack", rivalDecks: [{ label: "jund-kobold-blight-sacrifice", path: "/battle-box/jund-kobold-blight-sacrifice" }], cards: [{ name: "Call of the Conclave", count: 4, role: "spell" }, { name: "Advent of the Wurm", count: 4, role: "spell" }, { name: "Rootborn Defenses", count: 4, role: "spell" }, { name: "Druid's Deliverance", count: 4, role: "spell" }, { name: "Sundering Growth", count: 4, role: "spell" }, { name: "Trostani, Selesnya's Voice", count: 2, role: "spell" }, { name: "Armada Wurm", count: 2, role: "spell" }, { name: "Intangible Virtue", count: 4, role: "spell" }, { name: "Raise the Alarm", count: 4, role: "spell" }, { name: "Selesnya Charm", count: 4, role: "spell" }, { name: "Selesnya Sanctuary", count: 4, role: "land" }, { name: "Blossoming Sands", count: 4, role: "land" }, { name: "Forest", count: 8, role: "land" }, { name: "Plains", count: 8, role: "land" }] }] }, 
{"id": "groq-versus-mashup", "title": "Groq Versus & Genre-Mashup: M25, Rivals, TMNT & Eldraine", "sets": ["A25", "RIX", "TMT", "WOE"], "drawerId": "Drawer K-01 · GROQ-VERSUS", "blogSlug": "groq-versus-m25-rix-tmnt-woe", "boosterMemory": "Built 100% from your scanned ManaBox + Deckbox pulls: 362 Masters 25, 491 Rivals of Ixalan, 402 TMNT, and 299 Wilds of Eldraine copies ($0 added spend).", "rareSeasoning": "Groq (openai/gpt-oss-120b) drafted 4 paired 60-card Versus matchups, then our validator locked every deck to 36 spells + 24 lands and stripped off-color/over-owned drifts.", "decks": [{"id": "a25-azorius-court-flicker", "name": "M25 Azorius Court & Blink", "colors": ["W", "U"], "colorIdentity": "WU", "rpgClass": "Wizard Diplomat", "rpgSupercharge": "Makes it hum: Court Hussar, Mystic of the Hidden Way, and Squadron Hawk — dig deep every turn while untapping evasion flyers and countermagic.", "rareSeasoning": "Squadron Hawk chains into Brainstorm to shuffle away dead cards while Arcane Denial and Counterspell protect your board.", "rivalDecks": [{"label": "M25 Golgari Graveyard & Cycling", "path": "/battle-box/a25-golgari-grave-cycle"}], "cards": [{"name": "Savannah Lions", "count": 4, "role": "spell"}, {"name": "Squadron Hawk", "count": 4, "role": "spell"}, {"name": "Court Hussar", "count": 4, "role": "spell"}, {"name": "Mystic of the Hidden Way", "count": 4, "role": "spell"}, {"name": "Dauntless Cathar", "count": 3, "role": "spell"}, {"name": "Geist of the Moors", "count": 3, "role": "spell"}, {"name": "Fathom Seer", "count": 3, "role": "spell"}, {"name": "Brainstorm", "count": 3, "role": "spell"}, {"name": "Counterspell", "count": 3, "role": "spell"}, {"name": "Arcane Denial", "count": 3, "role": "spell"}, {"name": "Pacifism", "count": 2, "role": "spell"}, {"name": "Plains", "count": 12, "role": "land"}, {"name": "Island", "count": 12, "role": "land"}]}, {"id": "a25-golgari-grave-cycle", "name": "M25 Golgari Graveyard & Cycling", "colors": ["B", "G"], "colorIdentity": "BG", "rpgClass": "Necromancer Druid", "rpgSupercharge": "Makes it hum: Dusk Legion Zealot, Nihil Spellbomb, and Vessel of Nascency — cycle through your library while Haunted Fengraf buys back threats.", "rareSeasoning": "Arbor Elf and Elvish Aberration ramp into Horror of the Broken Lands and Twisted Abomination while Murder and Disfigure clear blockers.", "rivalDecks": [{"label": "M25 Azorius Court & Blink", "path": "/battle-box/a25-azorius-court-flicker"}], "cards": [{"name": "Dusk Legion Zealot", "count": 4, "role": "spell"}, {"name": "Ainok Survivalist", "count": 4, "role": "spell"}, {"name": "Arbor Elf", "count": 3, "role": "spell"}, {"name": "Nettle Sentinel", "count": 3, "role": "spell"}, {"name": "Nezumi Cutthroat", "count": 3, "role": "spell"}, {"name": "Horror of the Broken Lands", "count": 3, "role": "spell"}, {"name": "Twisted Abomination", "count": 3, "role": "spell"}, {"name": "Nihil Spellbomb", "count": 4, "role": "spell"}, {"name": "Murder", "count": 3, "role": "spell"}, {"name": "Disfigure", "count": 3, "role": "spell"}, {"name": "Vessel of Nascency", "count": 3, "role": "spell"}, {"name": "Haunted Fengraf", "count": 4, "role": "land"}, {"name": "Swamp", "count": 10, "role": "land"}, {"name": "Forest", "count": 10, "role": "land"}]}, {"id": "rix-rakdos-pirate-plunder", "name": "RIX Brazen Coalition Pirates", "colors": ["B", "R"], "colorIdentity": "BR", "rpgClass": "Swashbuckling Rogue", "rpgSupercharge": "Makes it hum: Buccaneer's Bravado, Dusk Legion Zealot, and Fanatical Firebrand — punish blockers with surprise first strike and Treasure-fueled Bombard.", "rareSeasoning": "Brazen Freebooter and Fathom Fleet Boarder keep the curve low while Impale and Bombard clear big Dinosaurs.", "rivalDecks": [{"label": "RIX Sun Empire Dinosaurs", "path": "/battle-box/rix-gruul-dinosaur-stampede"}], "cards": [{"name": "Grasping Scoundrel", "count": 4, "role": "spell"}, {"name": "Fanatical Firebrand", "count": 4, "role": "spell"}, {"name": "Dusk Legion Zealot", "count": 4, "role": "spell"}, {"name": "Goblin Trailblazer", "count": 4, "role": "spell"}, {"name": "Fathom Fleet Boarder", "count": 4, "role": "spell"}, {"name": "Brazen Freebooter", "count": 4, "role": "spell"}, {"name": "Buccaneer's Bravado", "count": 4, "role": "spell"}, {"name": "Bombard", "count": 4, "role": "spell"}, {"name": "Moment of Craving", "count": 2, "role": "spell"}, {"name": "Impale", "count": 2, "role": "spell"}, {"name": "Swamp", "count": 12, "role": "land"}, {"name": "Mountain", "count": 12, "role": "land"}]}, {"id": "rix-gruul-dinosaur-stampede", "name": "RIX Sun Empire Dinosaurs", "colors": ["R", "G"], "colorIdentity": "RG", "rpgClass": "Primal Beastmaster", "rpgSupercharge": "Makes it hum: Knight of the Stampede, Frilled Deathspitter, and Colossal Dreadmaw — discount 4- and 6-drop Dinosaurs and trample over Pirates.", "rareSeasoning": "Aggressive Urge and Hunt the Weak turn Orazca Frillback and Stampeding Horncrest into two-for-one combat blowouts.", "rivalDecks": [{"label": "RIX Brazen Coalition Pirates", "path": "/battle-box/rix-rakdos-pirate-plunder"}], "cards": [{"name": "Sun-Collared Raptor", "count": 4, "role": "spell"}, {"name": "Giltgrove Stalker", "count": 4, "role": "spell"}, {"name": "Orazca Frillback", "count": 4, "role": "spell"}, {"name": "Frilled Deathspitter", "count": 4, "role": "spell"}, {"name": "Knight of the Stampede", "count": 4, "role": "spell"}, {"name": "Stampeding Horncrest", "count": 4, "role": "spell"}, {"name": "Colossal Dreadmaw", "count": 4, "role": "spell"}, {"name": "Aggressive Urge", "count": 4, "role": "spell"}, {"name": "Hunt the Weak", "count": 2, "role": "spell"}, {"name": "Tilonalli's Crown", "count": 2, "role": "spell"}, {"name": "Mountain", "count": 11, "role": "land"}, {"name": "Forest", "count": 13, "role": "land"}]}, {"id": "tmt-dimir-foot-clan-pizza", "name": "TMNT Foot Clan & Sewer Mutants", "colors": ["U", "B"], "colorIdentity": "UB", "rpgClass": "Shadow Ninja", "rpgSupercharge": "Makes it hum: Oroku Saki, Shredder Rising, Sewer-veillance Cam, and Return to the Sewers — loop sneaky Foot Clan triggers while Negate protects your board.", "rareSeasoning": "Donatello, Gadget Master, Madame Null, Power Broker, and Conqueror's Flail (PZA) lock down opposing combat tricks.", "rivalDecks": [{"label": "WOE Storybook Tap & Virtues", "path": "/battle-box/woe-azorius-storybook-tap"}], "cards": [{"name": "Oroku Saki, Shredder Rising", "count": 4, "role": "spell"}, {"name": "Foot Mystic", "count": 4, "role": "spell"}, {"name": "Tunnel Rats", "count": 4, "role": "spell"}, {"name": "Squirrelanoids", "count": 4, "role": "spell"}, {"name": "Stockman, Mad Fly-entist", "count": 4, "role": "spell"}, {"name": "Utrom Scientists", "count": 3, "role": "spell"}, {"name": "Sewer-veillance Cam", "count": 4, "role": "spell"}, {"name": "Negate", "count": 3, "role": "spell"}, {"name": "Return to the Sewers", "count": 3, "role": "spell"}, {"name": "Donatello, Gadget Master", "count": 1, "role": "spell"}, {"name": "Madame Null, Power Broker", "count": 1, "role": "spell"}, {"name": "Conqueror's Flail", "count": 1, "role": "spell"}, {"name": "Foot Headquarters", "count": 2, "role": "land"}, {"name": "Island", "count": 11, "role": "land"}, {"name": "Swamp", "count": 11, "role": "land"}]}, {"id": "woe-azorius-storybook-tap", "name": "WOE Storybook Tap & Virtues", "colors": ["W", "U"], "colorIdentity": "WU", "rpgClass": "Feycourt Scholar", "rpgSupercharge": "Makes it hum: Sharae of Numbing Depths, Succumb to the Cold, and Virtue of Loyalty — tap down Foot Clan ninjas to draw cards and scale a knight army.", "rareSeasoning": "Blind Obedience and Grasp of Fate (WOT) pair with Cheeky House-Mouse and Icewrought Sentry for clean fairytale tempo.", "rivalDecks": [{"label": "TMNT Foot Clan & Sewer Mutants", "path": "/battle-box/tmt-dimir-foot-clan-pizza"}], "cards": [{"name": "Hopeful Vigil", "count": 4, "role": "spell"}, {"name": "Sharae of Numbing Depths", "count": 3, "role": "spell"}, {"name": "Virtue of Loyalty // Ardenvale Fealty", "count": 2, "role": "spell"}, {"name": "Succumb to the Cold", "count": 3, "role": "spell"}, {"name": "Bitter Chill", "count": 2, "role": "spell"}, {"name": "Icewrought Sentry", "count": 2, "role": "spell"}, {"name": "Living Lectern", "count": 2, "role": "spell"}, {"name": "Picklock Prankster // Free the Fae", "count": 2, "role": "spell"}, {"name": "Splashy Spellcaster", "count": 2, "role": "spell"}, {"name": "Beluna's Gatekeeper // Entry Denied", "count": 2, "role": "spell"}, {"name": "Cheeky House-Mouse // Squeak By", "count": 2, "role": "spell"}, {"name": "Chancellor of Tales", "count": 2, "role": "spell"}, {"name": "Prophetic Prism", "count": 3, "role": "spell"}, {"name": "Grasp of Fate", "count": 2, "role": "spell"}, {"name": "Spreading Seas", "count": 2, "role": "spell"}, {"name": "Blind Obedience", "count": 1, "role": "spell"}, {"name": "Plains", "count": 12, "role": "land"}, {"name": "Island", "count": 12, "role": "land"}]}, {"id": "tmt-rix-pizza-dinosaurs", "name": "Pizza-Powered Dinosaurs (TMNT × RIX)", "colors": ["R", "G"], "colorIdentity": "RG", "rpgClass": "Chrono-Rex Ranger", "rpgSupercharge": "Makes it hum: Guac & Marshmallow Pizza, Manhole Missile, and Colossal Dreadmaw — feed Turtles and Dinosaurs with pizza tokens while trampling through.", "rareSeasoning": "Casey Jones, Vigilante and Slash, Reptile Rampager (TMT) team up with RIX Dinosaurs and Zog, Triceraton Castaway.", "rivalDecks": [{"label": "Grimm's Time Capsule (WOE × A25)", "path": "/battle-box/woe-a25-grimms-time-capsule"}], "cards": [{"name": "Guac & Marshmallow Pizza", "count": 4, "role": "spell"}, {"name": "Manhole Missile", "count": 4, "role": "spell"}, {"name": "Zog, Triceraton Castaway", "count": 4, "role": "spell"}, {"name": "Primordial Pachyderm", "count": 4, "role": "spell"}, {"name": "Ragamuffin Raptor", "count": 4, "role": "spell"}, {"name": "Raphael, Tough Turtle", "count": 3, "role": "spell"}, {"name": "Rocksteady, Crash Courser", "count": 3, "role": "spell"}, {"name": "Colossal Dreadmaw", "count": 4, "role": "spell"}, {"name": "Frilled Deathspitter", "count": 4, "role": "spell"}, {"name": "Casey Jones, Vigilante", "count": 1, "role": "spell"}, {"name": "Slash, Reptile Rampager", "count": 1, "role": "spell"}, {"name": "Mountain", "count": 11, "role": "land"}, {"name": "Forest", "count": 13, "role": "land"}]}, {"id": "woe-a25-grimms-time-capsule", "name": "Grimm's Time Capsule (WOE × A25)", "colors": ["W", "G"], "colorIdentity": "WG", "rpgClass": "Fairy-Tale Archivist", "rpgSupercharge": "Makes it hum: Bestial Bloodline, Season of Growth, and Presence of Gond — turn WOE Adventure/Role auras and A25 Arbor Elf into endless cards and tokens.", "rareSeasoning": "Greater Auramancy and Primal Vigor (WOT) supercharge Faunsbane Troll and Syr Armont, the Redeemer.", "rivalDecks": [{"label": "Pizza-Powered Dinosaurs (TMNT × RIX)", "path": "/battle-box/tmt-rix-pizza-dinosaurs"}], "cards": [{"name": "Arbor Elf", "count": 3, "role": "spell"}, {"name": "Savannah Lions", "count": 4, "role": "spell"}, {"name": "Squadron Hawk", "count": 4, "role": "spell"}, {"name": "Auramancer", "count": 3, "role": "spell"}, {"name": "Bestial Bloodline", "count": 4, "role": "spell"}, {"name": "Ferocious Werefox // Guard Change", "count": 3, "role": "spell"}, {"name": "Leaping Ambush", "count": 3, "role": "spell"}, {"name": "Presence of Gond", "count": 3, "role": "spell"}, {"name": "Season of Growth", "count": 2, "role": "spell"}, {"name": "Faunsbane Troll", "count": 2, "role": "spell"}, {"name": "Syr Armont, the Redeemer", "count": 2, "role": "spell"}, {"name": "Greater Auramancy", "count": 1, "role": "spell"}, {"name": "Primal Vigor", "count": 1, "role": "spell"}, {"name": "Intangible Virtue", "count": 1, "role": "spell"}, {"name": "Plains", "count": 12, "role": "land"}, {"name": "Forest", "count": 12, "role": "land"}]}]}, {"id": "email-550-inspiration-forge", "title": "Email-550 Inspiration Forge: 60-Card To-Build Shells", "sets": ["RIX", "WOE", "WOT", "CMR", "BRR", "STX"], "drawerId": "Drawer L-01 · EMAIL-550-FORGE", "blogSlug": "groq-versus-m25-rix-tmnt-woe", "boosterMemory": "Built directly from your newly appended 73 cards + ManaBox CSV staples ($0 added spend), pairing 36-spell / 24-land 60-card shells for instant Battle Box play.", "rareSeasoning": "Ghalta, Primal Hunger, Johann, Apprentice Sorcerer, and Syr Ginger, the Meal Ender anchor three distinct 60-card archetypes.", "decks": [{"id": "email550-mono-green-beanstalk-cascade", "name": "Mono-Green Beanstalk Cascade", "colors": ["G"], "colorIdentity": "G", "rpgClass": "Primal Cascade Titan", "rpgSupercharge": "Makes it hum · engine cards: Ghalta, Primal Hunger, Up the Beanstalk, Garruk's Uprising, and Unnatural Growth — draw cards off discounted 12-drops and cascade threats while doubling power in combat.", "rareSeasoning": "Thunderous Debut and Gaea's Gift protect Ghalta while Annoyed Altisaur and Maelstrom Colossus chain free spells.", "rivalDecks": [{"label": "Izzet Pirate-Wizard Monarch", "path": "/battle-box/email550-izzet-pirate-wizard-monarch"}], "cards": [{"name": "Llanowar Elves", "count": 4, "role": "spell"}, {"name": "Rampant Growth", "count": 4, "role": "spell"}, {"name": "Elvish Visionary", "count": 4, "role": "spell"}, {"name": "Up the Beanstalk", "count": 4, "role": "spell"}, {"name": "Garruk's Uprising", "count": 3, "role": "spell"}, {"name": "Unnatural Growth", "count": 2, "role": "spell"}, {"name": "Annoyed Altisaur", "count": 4, "role": "spell"}, {"name": "Maelstrom Colossus", "count": 3, "role": "spell"}, {"name": "Ghalta, Primal Hunger", "count": 2, "role": "spell"}, {"name": "Bushwhack", "count": 3, "role": "spell"}, {"name": "Gaea's Gift", "count": 3, "role": "spell"}, {"name": "Guildless Commons", "count": 2, "role": "land"}, {"name": "Forest", "count": 22, "role": "land"}]}, {"id": "email550-izzet-pirate-wizard-monarch", "name": "Izzet Pirate-Wizard Cascade & Monarch", "colors": ["U", "R"], "colorIdentity": "UR", "rpgClass": "Storm-Deck Corsair", "rpgSupercharge": "Makes it hum · engine cards: Johann, Apprentice Sorcerer, Boarding Party, Azure Fleet Admiral, and Fall from Favor — cast instants/sorceries off the top while trading Monarch for cascade value.", "rareSeasoning": "Scholar of the Ages and Temporal Eddy buy back your best spells and clear blockers to reclaim the crown.", "rivalDecks": [{"label": "Mono-Green Beanstalk Cascade", "path": "/battle-box/email550-mono-green-beanstalk-cascade"}], "cards": [{"name": "Johann, Apprentice Sorcerer", "count": 3, "role": "spell"}, {"name": "Boarding Party", "count": 4, "role": "spell"}, {"name": "Azure Fleet Admiral", "count": 4, "role": "spell"}, {"name": "Fall from Favor", "count": 4, "role": "spell"}, {"name": "Scholar of the Ages", "count": 2, "role": "spell"}, {"name": "Opt", "count": 4, "role": "spell"}, {"name": "Counterspell", "count": 4, "role": "spell"}, {"name": "Lightning Strike", "count": 4, "role": "spell"}, {"name": "Witchstalker Frenzy", "count": 3, "role": "spell"}, {"name": "Temporal Eddy", "count": 4, "role": "spell"}, {"name": "Swiftwater Cliffs", "count": 4, "role": "land"}, {"name": "Izzet Boilerworks", "count": 4, "role": "land"}, {"name": "Island", "count": 8, "role": "land"}, {"name": "Mountain", "count": 8, "role": "land"}]}, {"id": "email550-colorless-anvil-golems", "name": "Colorless Anvil Golems", "colors": [], "colorIdentity": "C", "rpgClass": "Pastry Forgemaster", "rpgSupercharge": "Makes it hum · engine cards: Syr Ginger, the Meal Ender, Semblance Anvil, Lodestone Golem, and Golem Artisan — discount artifact golems by 2 mana and grow Syr Ginger whenever artifacts hit the bin.", "rareSeasoning": "Staunch Throneguard introduces Monarch while Sunset Pyramid and War Room keep the colorless engine fueled.", "rivalDecks": [{"label": "Mono-Green Beanstalk Cascade", "path": "/battle-box/email550-mono-green-beanstalk-cascade"}], "cards": [{"name": "Syr Ginger, the Meal Ender", "count": 3, "role": "spell"}, {"name": "Semblance Anvil", "count": 4, "role": "spell"}, {"name": "Lodestone Golem", "count": 4, "role": "spell"}, {"name": "Golem Artisan", "count": 4, "role": "spell"}, {"name": "Lead Golem", "count": 4, "role": "spell"}, {"name": "Patagia Golem", "count": 4, "role": "spell"}, {"name": "Staunch Throneguard", "count": 3, "role": "spell"}, {"name": "Sunset Pyramid", "count": 4, "role": "spell"}, {"name": "Mind Stone", "count": 4, "role": "spell"}, {"name": "Meteorite", "count": 2, "role": "spell"}, {"name": "War Room", "count": 2, "role": "land"}, {"name": "Darksteel Citadel", "count": 4, "role": "land"}, {"name": "Guildless Commons", "count": 2, "role": "land"}, {"name": "Wastes", "count": 16, "role": "land"}]}]}];
