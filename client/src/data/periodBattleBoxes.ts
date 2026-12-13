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
          { label: "Growing Pains", path: "/battle-box" },
          {
            label: "mono-white-lifegain-sunbond-heroic",
            path: "/deck-gallery/mono-white-lifegain-sunbond-heroic",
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
          { label: "Spell-Fu", path: "/battle-box" },
          { label: "azorius-control", path: "/deck-gallery/azorius-control" },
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
            path: "/deck-gallery/theros-boros-soldiers",
          },
          {
            label: "goblin-cavalcade",
            path: "/deck-gallery/goblin-cavalcade",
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
            path: "/deck-gallery/deck-green-blue-black-ipa",
          },
          {
            label: "deck-kavu-pauper",
            path: "/deck-gallery/deck-kavu-pauper",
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
            path: "/deck-gallery/deck-black-grave-delrach-sac",
          },
          {
            label: "deck-the-slivers-modified-precon",
            path: "/deck-gallery/deck-the-slivers-modified-precon",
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
            path: "/deck-gallery/theros-boros-soldiers",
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
          { label: "azorius-control", path: "/deck-gallery/azorius-control" },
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
            path: "/deck-gallery/oldschool-zombie-tribal",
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
            path: "/deck-gallery/theros-boros-soldiers",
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
{ label: "deck-the-slivers-modified-precon", path: "/deck-gallery/deck-the-slivers-modified-precon" },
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
{ label: "deck-black-shadow-rack", path: "/deck-gallery/deck-black-shadow-rack" },
{ label: "deck-black-grave-delrach-sac", path: "/deck-gallery/deck-black-grave-delrach-sac" },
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
{ label: "azorius-control", path: "/deck-gallery/azorius-control" },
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
{ label: "rg-eldrazi-ramp-stompy", path: "/deck-gallery/rg-eldrazi-ramp-stompy" },
{ label: "kavu-beastmaster", path: "/deck-gallery/kavu-beastmaster" },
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
{ id: "c17-brawlternative-oddballs", title: "C17 Brawl-ternative: Cats, Wizards & Oddball Rivals", sets: ["C17", "C14", "ORI", "TMP", "A25", "WOE"], drawerId: "Drawer G-01 · C17-ODDBALLS", blogSlug: "c17-brawlternative-oddballs", boosterMemory: "Keeping C17 Draconic Domination and Vampiric Bloodlust sealed on the shelf while turning the two opened C17 decks (Feline Ferocity and Arcane Wizardry) into 60-card Brawl-ternatives paired with two wacky cross-era tribal rivals from opened bulk.", rareSeasoning: "1x Arahbo, Roar of the World, 1x Inalla, Archmage Ritualist, 1x Dauthi Embrace, and 1x Lord Skitter, Sewer King — while The Ur-Dragon and Edgar Markov stay sealed.", decks: [ { id: "arahbo-cat-voltron", name: "Arahbo's Cat-Voltron", colors: ["G", "W"], colorIdentity: "GW", rpgClass: "Pride Pack-Leader", rpgSupercharge: "Makes it hum · engine cards: Arahbo, Roar of the World, Nazahn, Revered Bladesmith, Hammer of Nazahn, Leonin Shikari, and Qasali Slingers turn Feline Ferocity + Nahiri equipment bulk into armored lethal.", rareSeasoning: "1x Arahbo, Roar of the World or 1x Mirari's Wake from the opened Feline Ferocity shell", rivalDecks: [{ label: "bant-renown-paladins", path: "/battle-box" }], cards: [ { name: "Arahbo, Roar of the World", count: 1, role: "spell" }, { name: "Nazahn, Revered Bladesmith", count: 1, role: "spell" }, { name: "Balan, Wandering Knight", count: 2, role: "spell" }, { name: "Kemba, Kha Regent", count: 2, role: "spell" }, { name: "Leonin Shikari", count: 2, role: "spell" }, { name: "Fleecemane Lion", count: 4, role: "spell" }, { name: "Qasali Pridemage", count: 4, role: "spell" }, { name: "Qasali Slingers", count: 2, role: "spell" }, { name: "Hungry Lynx", count: 2, role: "spell" }, { name: "Hammer of Nazahn", count: 1, role: "spell" }, { name: "Sword of Vengeance", count: 2, role: "spell" }, { name: "Loxodon Warhammer", count: 2, role: "spell" }, { name: "Bonesplitter", count: 4, role: "spell" }, { name: "Swiftfoot Boots", count: 2, role: "spell" }, { name: "Condemn", count: 3, role: "spell" }, { name: "Cultivate", count: 2, role: "spell" }, { name: "Selesnya Sanctuary", count: 4, role: "land" }, { name: "Blossoming Sands", count: 4, role: "land" }, { name: "Plains", count: 8, role: "land" }, { name: "Forest", count: 8, role: "land" } ] }, { id: "inalla-etb-wizard-circus", name: "Inalla's ETB Wizard Circus", colors: ["U", "B", "R"], colorIdentity: "UBR", rpgClass: "Archmage Illusionist", rpgSupercharge: "Makes it hum · engine cards: Inalla, Archmage Ritualist, Azami, Lady of Scrolls, Sea Gate Oracle, Man-o'-War, and Bloodline Necromancer double every bounce and prowess trigger from Arcane Wizardry + Origins/M25 bulk.", rareSeasoning: "1x Inalla, Archmage Ritualist or 1x Kess, Dissident Mage from Arcane Wizardry", rivalDecks: [{ label: "azorius-blink-squads", path: "/battle-box" }], cards: [ { name: "Inalla, Archmage Ritualist", count: 1, role: "spell" }, { name: "Kess, Dissident Mage", count: 1, role: "spell" }, { name: "Azami, Lady of Scrolls", count: 2, role: "spell" }, { name: "Bloodline Necromancer", count: 2, role: "spell" }, { name: "Vindictive Lich", count: 2, role: "spell" }, { name: "Sea Gate Oracle", count: 4, role: "spell" }, { name: "Merchant of Secrets", count: 3, role: "spell" }, { name: "Man-o'-War", count: 4, role: "spell" }, { name: "Separatist Voidmage", count: 3, role: "spell" }, { name: "Mage-Ring Bully", count: 3, role: "spell" }, { name: "Fiery Impulse", count: 4, role: "spell" }, { name: "Terminate", count: 3, role: "spell" }, { name: "Read the Bones", count: 2, role: "spell" }, { name: "Izzet Chronarch", count: 2, role: "spell" }, { name: "Crumbling Necropolis", count: 4, role: "land" }, { name: "Swiftwater Cliffs", count: 3, role: "land" }, { name: "Dismal Backwater", count: 3, role: "land" }, { name: "Island", count: 6, role: "land" }, { name: "Swamp", count: 4, role: "land" }, { name: "Mountain", count: 4, role: "land" } ] }, { id: "dauthi-shadow-specter-discard", name: "Dauthi Shadow & Specter Discard", colors: ["B"], colorIdentity: "B", rpgClass: "Shadow Stalker", rpgSupercharge: "Makes it hum · engine cards: Dauthi Slayer, Dauthi Horror, Hypnotic Specter, Dark Ritual, and Megrim race overhead with unblockable Tempest shadow while shredding hands.", rareSeasoning: "1x Dauthi Embrace or 1x Bottomless Pit from the Tempest binder", rivalDecks: [{ label: "deck-black-shadow-rack", path: "/deck-gallery/deck-black-shadow-rack" }], cards: [ { name: "Dauthi Slayer", count: 4, role: "spell" }, { name: "Dauthi Horror", count: 4, role: "spell" }, { name: "Dauthi Marauder", count: 4, role: "spell" }, { name: "Dauthi Jackal", count: 3, role: "spell" }, { name: "Hypnotic Specter", count: 4, role: "spell" }, { name: "Abyssal Specter", count: 3, role: "spell" }, { name: "Dark Ritual", count: 4, role: "spell" }, { name: "Duress", count: 4, role: "spell" }, { name: "Murder", count: 3, role: "spell" }, { name: "Megrim", count: 3, role: "spell" }, { name: "Haunted Fengraf", count: 4, role: "land" }, { name: "Swamp", count: 20, role: "land" } ] }, { id: "rats-food-bargain-aristocrats", name: "Rats, Food & Bargain Aristocrats", colors: ["B", "R"], colorIdentity: "BR", rpgClass: "Sewer Aristocrat", rpgSupercharge: "Makes it hum · engine cards: Tangled Colony, Twisted Sewer-Witch, Mintstrosity, Torch the Tower, and Sweettooth Witch turn Food, Rats, and Wicked Roles into Bargain drain.", rareSeasoning: "1x Lord Skitter, Sewer King or 1x Totentanz, Swarm Piper from Wilds of Eldraine", rivalDecks: [{ label: "rakdos-wicked-rats", path: "/battle-box" }], cards: [ { name: "Rat Out", count: 4, role: "spell" }, { name: "Tangled Colony", count: 4, role: "spell" }, { name: "Twisted Sewer-Witch", count: 4, role: "spell" }, { name: "Voracious Vermin", count: 4, role: "spell" }, { name: "Mintstrosity", count: 4, role: "spell" }, { name: "Sweettooth Witch", count: 4, role: "spell" }, { name: "Hopeless Nightmare", count: 4, role: "spell" }, { name: "Torch the Tower", count: 4, role: "spell" }, { name: "Gnawing Crescendo", count: 4, role: "spell" }, { name: "Bloodfell Caves", count: 4, role: "land" }, { name: "Evolving Wilds", count: 4, role: "land" }, { name: "Swamp", count: 10, role: "land" }, { name: "Mountain", count: 6, role: "land" } ] } ] },{ id: "format-hopper-gauntlet", title: "Format-Hopper Gauntlet: Vintage to Alt-Win", sets: ["3ED", "TMP", "ODY", "M15", "ORI", "KTK", "DGM", "RNA"], drawerId: "Drawer H-01 · FORMAT-HOPPER", blogSlug: "format-hopper-gauntlet-60-card", boosterMemory: "Pulling Vintage Dark Rituals, Premodern Oppositions, Modern Ensoul Scissors, 2015 Standard Jeskai Ascendancy, and Guildgate alt-win clones out of one time-hopping gauntlet box.", rareSeasoning: "1-2x Opposition, Ensoul Artifact / Hangarback Walker, Jeskai Ascendancy, Biovisionary, and Maze's End tucked into the gauntlet sleeves.", decks: [ { id: "ritual-smallpox-black-vise", name: "Turn-1 Ritual Smallpox & Black Vise", colors: ["B"], colorIdentity: "B", rpgClass: "Old-School Hexer", rpgSupercharge: "Makes it hum · engine cards: Dark Ritual, Hymn to Tourach, Smallpox, Black Vise, and The Rack punish full hands early and empty hands late while Duress and Sign in Blood keep the pressure locked.", rareSeasoning: "1x Yawgmoth's Will or 1x Phyrexian Negator from the Old-School binder", rivalDecks: [{ label: "deck-black-shadow-rack", path: "/deck-gallery/deck-black-shadow-rack" }, { label: "dauthi-shadow-specter-discard", path: "/battle-box/dauthi-shadow-specter-discard" }], cards: [ { name: "Dark Ritual", count: 4, role: "spell" }, { name: "Hymn to Tourach", count: 4, role: "spell" }, { name: "Smallpox", count: 4, role: "spell" }, { name: "Black Vise", count: 4, role: "spell" }, { name: "The Rack", count: 4, role: "spell" }, { name: "Duress", count: 4, role: "spell" }, { name: "Sign in Blood", count: 4, role: "spell" }, { name: "Hypnotic Specter", count: 4, role: "spell" }, { name: "Chainer's Edict", count: 2, role: "spell" }, { name: "Consume Spirit", count: 2, role: "spell" }, { name: "Mishra's Factory", count: 4, role: "land" }, { name: "Swamp", count: 20, role: "land" } ] }, { id: "opposition-tapdown-prison", name: "Opposition & Tap-Down Prison", colors: ["G", "U"], colorIdentity: "GU", rpgClass: "Premodern Warden", rpgSupercharge: "Makes it hum · engine cards: Opposition, Chatter of the Squirrel, Llanowar Elves, Whirler Rogue, and Counterspell turn every token and mana dork into an Icy Manipulator that locks down lands and blockers.", rareSeasoning: "1x Opposition or 1x Deranged Hermit from the Premodern binder", rivalDecks: [{ label: "simic-evasive-tempo-midrange", path: "/battle-box/simic-evasive-tempo-midrange" }, { label: "azorius-control", path: "/battle-box/azorius-control" }], cards: [ { name: "Opposition", count: 4, role: "spell" }, { name: "Chatter of the Squirrel", count: 4, role: "spell" }, { name: "Llanowar Elves", count: 4, role: "spell" }, { name: "Whirler Rogue", count: 4, role: "spell" }, { name: "Counterspell", count: 4, role: "spell" }, { name: "Memory Lapse", count: 4, role: "spell" }, { name: "Birds of Paradise", count: 4, role: "spell" }, { name: "Acorn Harvest", count: 4, role: "spell" }, { name: "Fact or Fiction", count: 4, role: "spell" }, { name: "Yavimaya Coast", count: 4, role: "land" }, { name: "Forest", count: 10, role: "land" }, { name: "Island", count: 10, role: "land" } ] }, { id: "ensoul-scissors-scrapyard", name: "Ensoul Scissors & Trash-for-Treasure", colors: ["U", "R"], colorIdentity: "UR", rpgClass: "Scrapyard Artificer", rpgSupercharge: "Makes it hum · engine cards: Ensoul Artifact, Darksteel Citadel, Ornithopter, Shrapnel Blast, Thopter Spy Network, and Trash for Treasure turn zero-mana trinkets into indestructible 5/5 beaters and five-damage blasts.", rareSeasoning: "1x Hangarback Walker or 1x Pia and Kiran Nalaar from the Origins binder", rivalDecks: [{ label: "izzet-crab-dagger-ping", path: "/battle-box/izzet-crab-dagger-ping" }], cards: [ { name: "Ensoul Artifact", count: 4, role: "spell" }, { name: "Ornithopter", count: 4, role: "spell" }, { name: "Shrapnel Blast", count: 4, role: "spell" }, { name: "Thopter Spy Network", count: 4, role: "spell" }, { name: "Trash for Treasure", count: 4, role: "spell" }, { name: "Pia and Kiran Nalaar", count: 2, role: "spell" }, { name: "Springleaf Drum", count: 4, role: "spell" }, { name: "Chief of the Foundry", count: 4, role: "spell" }, { name: "Thirst for Knowledge", count: 4, role: "spell" }, { name: "Myr Enforcer", count: 2, role: "spell" }, { name: "Darksteel Citadel", count: 4, role: "land" }, { name: "Izzet Boilerworks", count: 4, role: "land" }, { name: "Island", count: 8, role: "land" }, { name: "Mountain", count: 8, role: "land" } ] }, { id: "jeskai-ascendancy-cantrip-storm", name: "Jeskai Ascendancy Cantrip Storm", colors: ["U", "R", "W"], colorIdentity: "URW", rpgClass: "Monastery Tempest", rpgSupercharge: "Makes it hum · engine cards: Jeskai Ascendancy, Monastery Swiftspear, Seeker of the Way, Treasure Cruise, and Opt chain prowess triggers, loot steps, and untaps into lethal bursts.", rareSeasoning: "1x Jeskai Ascendancy or 1x Dig Through Time from the Khans of Tarkir binder", rivalDecks: [{ label: "jeskai-prowess-tempo", path: "/battle-box/jeskai-prowess-tempo" }], cards: [ { name: "Jeskai Ascendancy", count: 4, role: "spell" }, { name: "Monastery Swiftspear", count: 4, role: "spell" }, { name: "Seeker of the Way", count: 4, role: "spell" }, { name: "Treasure Cruise", count: 4, role: "spell" }, { name: "Raise the Alarm", count: 4, role: "spell" }, { name: "Opt", count: 4, role: "spell" }, { name: "Lightning Strike", count: 4, role: "spell" }, { name: "Defiant Strike", count: 4, role: "spell" }, { name: "Hordeling Outburst", count: 4, role: "spell" }, { name: "Mystic Monastery", count: 4, role: "land" }, { name: "Swiftwater Cliffs", count: 4, role: "land" }, { name: "Plains", count: 5, role: "land" }, { name: "Island", count: 6, role: "land" }, { name: "Mountain", count: 5, role: "land" } ] }, { id: "biovisionary-clones-mazes-end", name: "Biovisionary Clones & Maze's End", colors: ["G", "U", "W", "R"], colorIdentity: "WURG", rpgClass: "Guildgate Architect", rpgSupercharge: "Makes it hum · engine cards: Biovisionary, Rite of Replication, Cackling Counterpart, Progenitor Mimic, Maze's End, and Circuitous Route race toward two completely different alternate win conditions at once.", rareSeasoning: "1x Biovisionary or 1x Maze's End from the Return to Ravnica block binder", rivalDecks: [{ label: "simic-evasive-tempo-midrange", path: "/battle-box/simic-evasive-tempo-midrange" }], cards: [ { name: "Biovisionary", count: 4, role: "spell" }, { name: "Rite of Replication", count: 4, role: "spell" }, { name: "Cackling Counterpart", count: 4, role: "spell" }, { name: "Progenitor Mimic", count: 2, role: "spell" }, { name: "Circuitous Route", count: 4, role: "spell" }, { name: "Explore", count: 4, role: "spell" }, { name: "Gatecreeper Vine", count: 4, role: "spell" }, { name: "Guild Summit", count: 4, role: "spell" }, { name: "Gates Ablaze", count: 3, role: "spell" }, { name: "Fog", count: 3, role: "spell" }, { name: "Maze's End", count: 2, role: "land" }, { name: "Azorius Guildgate", count: 1, role: "land" }, { name: "Simic Guildgate", count: 1, role: "land" }, { name: "Selesnya Guildgate", count: 1, role: "land" }, { name: "Izzet Guildgate", count: 1, role: "land" }, { name: "Gruul Guildgate", count: 1, role: "land" }, { name: "Boros Guildgate", count: 1, role: "land" }, { name: "Golgari Guildgate", count: 1, role: "land" }, { name: "Dimir Guildgate", count: 1, role: "land" }, { name: "Rakdos Guildgate", count: 1, role: "land" }, { name: "Orzhov Guildgate", count: 1, role: "land" }, { name: "Forest", count: 6, role: "land" }, { name: "Island", count: 6, role: "land" } ] } ] }, 
];
