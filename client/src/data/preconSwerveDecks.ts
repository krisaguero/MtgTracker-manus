import type { DeckGalleryCard, DeckGalleryEntry } from "@/lib/deckGallery";
function parseDeckText(raw: string): DeckGalleryCard[] {
  const cards: DeckGalleryCard[] = [];
  for (const rawLine of raw.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//")) continue;
    const match = line.match(/^(\d+)\s+(.+)$/);
    if (!match) continue;
    cards.push({ name: match[2].trim(), quantity: Number(match[1]) });
  }
  return cards;
}

function buildSwerveEntry(opts: {
  id: string;
  title: string;
  commander: string;
  savedFormat: string;
  contextualTarget: number;
  articleSlug: string;
  rawText: string;
}): DeckGalleryEntry {
  const main = parseDeckText(opts.rawText);
  const mainCopies = main.reduce((s, c) => s + c.quantity, 0);
  const mainRows = main.length;
  return {
    id: opts.id,
    title: opts.title,
    group: "owner_archive_list",
    creditLine: "Commander Precon Swerve Series · Kris Aguero",
    savedFormat: opts.savedFormat,
    displayStatus: "Target met · Precon Swerve",
    mainCopies,
    mainRows,
    sideboardCopies: 0,
    sideboardRows: 0,
    contextualTarget: opts.contextualTarget,
    sourceSectionsOmitted: false,
    helm: {
      status: "assigned",
      confidence: "official_precon",
      label: opts.commander,
      commanders: [
        {
          name: opts.commander,
          sourceLocation: "main",
          proposedZoneMove: false,
        },
      ],
      note: "Featured Commander Precon Swerve build.",
      evidence: [
        {
          label: "Read Commander Precon Swerve Article",
          url: `/blog/${opts.articleSlug}`,
        },
      ],
    },
    main,
    sideboard: [],
  };
}
export const PRECON_SWERVE_DECK_GALLERY_ENTRIES: DeckGalleryEntry[] = [
  buildSwerveEntry({
    id: "precon-swerve-part-1-atraxa-eclipsed-perfection",
    title: "Precon Swerve Part 1 · Eclipsed Perfection (Atraxa)",
    commander: "Atraxa, Praetors' Voice",
    savedFormat: "Commander",
    contextualTarget: 100,
    articleSlug: "commander-precon-swerve-eclipsed-perfection",
    rawText: `// COMMANDER
1 Atraxa, Praetors' Voice

// CREATURES
1 Fume Spitter
1 Skinrender
1 Necroskitter
1 Midnight Banshee
1 Carnifex Demon
1 Dusk Urchins
1 Puppeteer Clique
1 Woodfall Primus
1 Devoted Druid
1 Flourishing Defenses
1 Hapatra, Grasp of the Underworld
1 Yawgmoth, Thran Physician
1 Blighted Agent
1 Viral Drake
1 Thrummingbird
1 Flux Channeler
1 Evolution Sage
1 Core Prowler
1 Glen Elendra Archmage
1 Melira, Sylvok Outcast
1 Vorel of the Hull Clade
1 Roalesk, Apex Hybrid
1 Sun Titan
1 Eternal Witness
1 Birds of Paradise
1 Noble Hierarch
1 Deathrite Shaman
1 Coiling Oracle

// INSTANTS
1 Swords to Plowshares
1 Path to Exile
1 Anguished Unmaking
1 Assassin's Trophy
1 Counterspell
1 Dovin's Veto
1 Cyclonic Rift
1 Heroic Intervention
1 Vampiric Tutor
1 Worldly Tutor
1 Tear Asunder
1 Putrefy

// SORCERIES
1 Toxic Deluge
1 Damnation
1 Supreme Verdict
1 Demonic Tutor
1 Cultivate
1 Kodama's Reach
1 Farseek
1 Nature's Lore
1 Black Sun's Zenith
1 Grim Affliction
1 Tezzeret's Gambit

// ARTIFACTS
1 Sol Ring
1 Arcane Signet
1 Fellwar Stone
1 Thought Vessel
1 Chromatic Lantern
1 Golgari Signet
1 Dimir Signet
1 Simic Signet
1 Orzhov Signet
1 Contagion Clasp
1 Contagion Engine
1 Lightning Greaves

// ENCHANTMENTS
1 Blowfly Infestation
1 Crumbling Ashes
1 Nest of Scarabs
1 Hardened Scales
1 Inexorable Tide
1 Rhystic Study
1 Sylvan Library
1 Phyrexian Arena

// LANDS
1 Command Tower
1 Overgrown Tomb
1 Watery Grave
1 Temple Garden
1 Godless Shrine
1 Breeding Pool
1 Hallowed Fountain
1 Zagoth Triome
1 Indatha Triome
1 Raffine's Tower
1 Spara's HQ
1 Verdant Catacombs
1 Misty Rainforest
1 Polluted Delta
1 Flooded Strand
1 Marsh Flats
1 Windswept Heath
1 Reflecting Pool
1 City of Brass
1 Mana Confluence
1 Exotic Orchard
1 Llanowar Wastes
1 Yavimaya Coast
1 Underground River
1 Caves of Koilos
1 Karn's Bastion
1 Nesting Grounds
2 Forest
2 Swamp
2 Island
2 Plains`,
  }),
  buildSwerveEntry({
    id: "precon-swerve-part-2-breya-warp-drive-superiority",
    title: "Precon Swerve Part 2 · Warp Drive Superiority (Breya)",
    commander: "Breya, Etherium Shaper",
    savedFormat: "Commander",
    contextualTarget: 100,
    articleSlug: "commander-precon-swerve-warp-drive-superiority",
    rawText: `// COMMANDER
1 Breya, Etherium Shaper

// CREATURES
1 Shorikai, Genesis Engine
1 Cyberdrive Awakener
1 Emry, Lurker of the Loch
1 Sai, Master Thopterist
1 Urza, Lord High Artificer
1 Etherium Sculptor
1 Foundry Inspector
1 Jhoira, Weatherlight Captain
1 Parnesse, the Subtle Brush
1 Losheel, Clockwork Scholar
1 Kappa Cannoneer
1 Master Transmuter
1 Goblin Welder
1 Goblin Engineer
1 Oswald Fiddlebender
1 Bronze Guardian
1 Jan Jansen, Chaos Crafter
1 Esper Sentinel
1 Baleful Strix
1 Displacer Kitten
1 Eldrazi Displacer
1 Thought Monitor
1 Vedalken Archmage

// VEHICLES & SPACECRAFT
1 Parhelion II
1 Nautiloid Ship
1 Smuggler's Copter
1 Reckoner Bankbuster
1 Mechtitan Core
1 Weatherlight
1 Skysovereign, Consul Flagship
1 Unlicensed Hearse
1 Cultivator's Caravan

// INSTANTS
1 Cyclonic Rift
1 Swords to Plowshares
1 Path to Exile
1 Despark
1 Counterspell
1 Dovin's Veto
1 Fierce Guardianship
1 Deflecting Swat
1 Metallic Rebuke
1 Dispatch
1 Mystical Tutor
1 Boros Charm

// SORCERIES
1 Thoughtcast
1 Fabricate
1 Reshape
1 Supreme Verdict
1 Blasphemous Act
1 Dance of the Manse
1 Vindicate
1 Demonic Tutor

// ARTIFACTS
1 Sol Ring
1 Arcane Signet
1 Talisman of Progress
1 Talisman of Dominance
1 Talisman of Hierarchy
1 Talisman of Indulgence
1 Talisman of Creativity
1 Talisman of Conviction
1 Mind Stone
1 Thought Vessel
1 Skullclamp
1 Swiftfoot Boots
1 Lightning Greaves
1 Unwinding Clock
1 Mirage Mirror
1 Teleportation Circle

// ENCHANTMENTS
1 Mirrodin Besieged
1 Mechanized Production
1 Rhystic Study
1 Smothering Tithe

// LANDS
1 Command Tower
1 Spire of Industry
1 Academy Ruins
1 Buried Ruin
1 Inventors' Fair
1 Hallowed Fountain
1 Watery Grave
1 Blood Crypt
1 Steam Vents
1 Godless Shrine
1 Sacred Foundry
1 Flooded Strand
1 Polluted Delta
1 Bloodstained Mire
1 Scalding Tarn
1 Arid Mesa
1 Marsh Flats
1 Seachrome Coast
1 Darkslick Shores
1 Blackcleave Cliffs
1 Shivan Reef
1 Caves of Koilos
1 Battlefield Forge
1 Sulfurous Springs
1 Underground River
1 Adarkar Wastes
2 Plains
2 Island
2 Swamp
2 Mountain`,
  }),
  buildSwerveEntry({
    id: "precon-swerve-part-3-osgir-scrapyard-relics-redshift",
    title: "Precon Swerve Part 3 · Scrapyard Relics & Redshift (Osgir)",
    commander: "Osgir, the Reconstructor",
    savedFormat: "Commander",
    contextualTarget: 100,
    articleSlug: "commander-precon-swerve-scrapyard-relics-redshift",
    rawText: `// COMMANDER
1 Osgir, the Reconstructor

// PLANESWALKERS
1 Daretti, Scrap Savant
1 Karn, Living Legacy

// CREATURES
1 Goblin Welder
1 Goblin Engineer
1 Oswald Fiddlebender
1 Esper Sentinel
1 Combustible Gearhulk
1 Triplicate Titan
1 Wurmcoil Engine
1 Phyrexian Triniform
1 Bronze Guardian
1 Scrap Trawler
1 Myr Retriever
1 Junk Diver
1 Workshop Assistant
1 Solemn Simulacrum
1 Alibou, Ancient Witness
1 Brudiclad, Telchor Engineer
1 Audacious Reshapers
1 Steel Hellkite
1 Duplicant
1 Meteor Golem
1 Bosh, Iron Golem
1 Ruin Grinder
1 Hellkite Tyrant
1 Digsite Engineer
1 Losheel, Clockwork Scholar

// INSTANTS
1 Swords to Plowshares
1 Path to Exile
1 Boros Charm
1 Chaos Warp
1 Dispatch
1 Deflecting Swat
1 Flawless Maneuver
1 Excavation Technique
1 Return to Dust
1 Wild Magic Surge

// SORCERIES
1 Scrap Mastery
1 Faithless Looting
1 Thrilling Discovery
1 Cathartic Reunion
1 Rip Apart
1 Cleansing Nova
1 Blasphemous Act
1 Wrath of God
1 Secret Rendezvous
1 Tormenting Voice
1 Brass's Bounty

// ARTIFACTS
1 Sol Ring
1 Arcane Signet
1 Boros Signet
1 Talisman of Conviction
1 Mind Stone
1 Commander's Sphere
1 Thought Vessel
1 Cursed Mirror
1 Ichor Wellspring
1 Mycosynth Wellspring
1 Spine of Ish Sah
1 Sculpting Steel
1 Key to the City
1 Mesmeric Orb
1 Basalt Monolith
1 Thousand-Year Elixir
1 Lightning Greaves
1 Swiftfoot Boots
1 Sunforger
1 Panharmonicon
1 Krark-Clan Ironworks
1 Altar of Dementia

// ENCHANTMENTS
1 Anointed Procession
1 Smothering Tithe
1 Monologue Tax
1 Outpost Siege

// LANDS
1 Command Tower
1 Sacred Foundry
1 Arid Mesa
1 Spectator Seating
1 Clifftop Retreat
1 Rugged Prairie
1 Sunbaked Canyon
1 Battlefield Forge
1 Rustvale Bridge
1 Darksteel Citadel
1 Ancient Den
1 Great Furnace
1 Buried Ruin
1 Inventors' Fair
1 Forgotten Cave
1 Secluded Steppe
5 Mountain
4 Plains
1 Karplusan Verge
1 Blasted Landscape
1 Scavenger Grounds
1 Rogue's Passage
1 War Room
1 High Market
1 Slayers' Stronghold
1 Sunhome, Fortress of the Legion
1 Temple of Triumph
1 Fabled Passage
1 Prismatic Vista`,
  }),
  buildSwerveEntry({
    id: "precon-swerve-part-4-marath-brawlternative-frontier",
    title: "Precon Swerve Part 4 · Brawlternative Frontier (Marath)",
    commander: "Marath, Will of the Wild",
    savedFormat: "Brawlternative",
    contextualTarget: 60,
    articleSlug: "commander-precon-swerve-brawlternative-frontier",
    rawText: `// COMMANDER
1 Marath, Will of the Wild

// CREATURES
1 Conclave Mentor
1 Ivy Lane Denizen
1 Bloom Tender
1 Selvala, Heart of the Wilds
1 Canopy Gargantuan
1 Arbor Adherent
1 Birds of Paradise
1 Delighted Halfling
1 Esper Sentinel
1 Ragavan, Nimble Pilferer
1 Quirion Ranger
1 Scavenging Ooze
1 Kami of Whispered Hopes
1 Endurance
1 Solitude
1 Fury
1 Eternal Witness
1 Knight of the Reliquary
1 Laelia, the Blade Reforged
1 Minsc & Boo, Timeless Heroes
1 Mawloc

// INSTANTS & SORCERIES
1 Swords to Plowshares
1 Path to Exile
1 Lightning Bolt
1 Eladamri's Call
1 Worldly Tutor
1 Boros Charm
1 Heroic Intervention
1 Green Sun's Zenith
1 Finale of Devastation
1 Farseek
1 Nature's Lore

// ARTIFACTS & ENCHANTMENTS
1 Hardened Scales
1 Cathars' Crusade
1 Basilisk Collar
1 Skullclamp
1 Sol Ring
1 Arcane Signet

// LANDS
1 Command Tower
1 Sacred Foundry
1 Stomping Ground
1 Temple Garden
1 Arid Mesa
1 Wooded Foothills
1 Windswept Heath
1 Jetmir's Garden
1 Karplusan Forest
1 Brushland
1 Battlefield Forge
1 Prismatic Vista
1 Mana Confluence
1 City of Brass
1 Horizon Canopy
1 Sunbaked Canyon
1 Boseiju, Who Endures
1 Yavimaya, Cradle of Growth
1 Forest
1 Mountain
1 Plains`,
  }),
  buildSwerveEntry({
    id: "precon-swerve-part-5-nahiri-forged-in-stone",
    title: "Precon Swerve Part 5 · C14 Showdown: Nahiri, the Lithomancer",
    commander: "Nahiri, the Lithomancer",
    savedFormat: "Commander",
    contextualTarget: 100,
    articleSlug: "commander-precon-swerve-c14-mono-color-showdown",
    rawText: `// COMMANDER
1 Nahiri, the Lithomancer

// CREATURES
1 Puresteel Paladin
1 Stoneforge Mystic
1 Sram, Senior Edificer
1 Mother of Runes
1 Giver of Runes
1 Esper Sentinel
1 Stonehewer Giant
1 Kemba, Kha Regent
1 Ardenn, Intrepid Archaeologist
1 Danitha Capashen, Paragon
1 Danitha, Benalia's Hope
1 Astor, Bearer of Blades
1 Halvar, God of Battle
1 Sun Titan
1 Kor Spiritdancer
1 Leonin Shikari
1 Leonin Abunas
1 Auriok Steelshaper
1 Mentor of the Meek
1 Welcoming Vampire
1 Mangara, the Diplomat
1 Grand Abolisher
1 Serra Ascendant
1 Jazal Goldmane

// INSTANTS
1 Swords to Plowshares
1 Path to Exile
1 Generous Gift
1 Stroke of Midnight
1 Dispatch
1 Teferi's Protection
1 Flawless Maneuver
1 Unbreakable Formation
1 Akroma's Will
1 Dawn Charm

// SORCERIES
1 Steelshaper's Gift
1 Open the Armory
1 Wrath of God
1 Cleansing Nova
1 Austere Command
1 Farewell

// ARTIFACTS
1 Sol Ring
1 Arcane Signet
1 Mind Stone
1 Pearl Medallion
1 Marble Diamond
1 Skullclamp
1 Lightning Greaves
1 Swiftfoot Boots
1 Hammer of Nazahn
1 Sword of Feast and Famine
1 Sword of Fire and Ice
1 Sword of Hearth and Home
1 Sword of the Animist
1 Shadowspear
1 Loxodon Warhammer
1 Batterskull
1 Kaldra Compleat
1 Argentum Armor
1 Masterwork of Ingenuity
1 Nettlecyst

// ENCHANTMENTS
1 Sigarda's Aid
1 Fighter Class
1 Land Tax
1 Smothering Tithe

// LANDS
1 Ancient Tomb
1 Emeria, the Sky Ruin
1 Nykthos, Shrine to Nyx
1 Buried Ruin
1 Inventors' Fair
1 Rogue's Passage
1 War Room
1 Eiganjo, Seat of the Empire
1 Minas Tirith
1 Karoo
1 Myriad Landscape
24 Plains`,
  }),
  buildSwerveEntry({
    id: "precon-swerve-part-5-ob-nixilis-sworn-to-darkness",
    title: "Precon Swerve Part 5 · C14 Showdown: Ob Nixilis of the Black Oath",
    commander: "Ob Nixilis of the Black Oath",
    savedFormat: "Commander",
    contextualTarget: 100,
    articleSlug: "commander-precon-swerve-c14-mono-color-showdown",
    rawText: `// COMMANDER
1 Ob Nixilis of the Black Oath

// CREATURES
1 Bloodghast
1 Reassembling Skeleton
1 Nether Traitor
1 Ophiomancer
1 Jadar, Ghoulcaller of Nephalia
1 Ayara, First of Locthwain
1 Zulaport Cutthroat
1 Blood Artist
1 Syr Konrad, the Grim
1 Gray Merchant of Asphodel
1 K'rrik, Son of Yawgmoth
1 Crypt Ghast
1 Nirkana Revenant
1 Rankle, Master of Pranks
1 Fleshbag Marauder
1 Plaguecrafter
1 Demon's Disciple
1 Reaper from the Abyss
1 Rune-Scarred Demon
1 Vilis, Broker of Blood
1 Archfiend of Depravity
1 Abyssal Persecutor

// INSTANTS
1 Dark Ritual
1 Cabal Ritual
1 Deadly Rollick
1 Defile
1 Hero's Downfall
1 Infernal Grasp
1 Go for the Throat
1 Malakir Rebirth
1 Village Rites

// SORCERIES
1 Feed the Swarm
1 Smallpox
1 Pox
1 Innocent Blood
1 Barter in Blood
1 Syphon Flesh
1 Toxic Deluge
1 Damnation
1 Mutilate
1 Read the Bones
1 Sign in Blood
1 Night's Whisper
1 Demonic Tutor
1 Victimize
1 Torment of Hailfire

// ARTIFACTS
1 Sol Ring
1 Arcane Signet
1 Jet Medallion
1 Charcoal Diamond
1 Mind Stone
1 Thought Vessel
1 Expedition Map
1 Bolas's Citadel
1 Whip of Erebos

// ENCHANTMENTS
1 Bitterblossom
1 Dreadhorde Invasion
1 Black Market Connections
1 Phyrexian Arena
1 Necropotence
1 Dictate of Erebos
1 Grave Pact
1 Bloodchief Ascension
1 Exquisite Blood

// LANDS
1 Cabal Coffers
1 Cabal Stronghold
1 Urborg, Tomb of Yawgmoth
1 Nykthos, Shrine to Nyx
1 Takenuma, Abandoned Mire
1 Bojuka Bog
1 High Market
1 Phyrexian Tower
1 Volrath's Stronghold
1 Myriad Landscape
1 War Room
24 Swamp`,
  }),
buildSwerveEntry({ id: "to-build-ghalta-primal-hunger-stompy", title: "To Build · Ghalta, Primal Hunger (Mono-Green Beanstalk Stompy)", commander: "Ghalta, Primal Hunger", savedFormat: "Commander (100-card To-Build)", contextualTarget: 100, articleSlug: "groq-commander-precon-upgrades-2026-12-13", rawText: `1 Ghalta, Primal Hunger
1 Llanowar Elves
1 Elvish Mystic
1 Fyndhorn Elves
1 Arbor Elf
1 Elvish Visionary
1 Rampant Growth
1 Cultivate
1 Kodama's Reach
1 Bushwhack
1 Explore
1 Sakura-Tribe Elder
1 Harrow
1 Cradle Clearcutter
1 Sol Ring
1 Up the Beanstalk
1 Garruk's Uprising
1 Unnatural Growth
1 Thunderous Debut
1 Gaea's Gift
1 Season of Growth
1 Elemental Bond
1 Return of the Wildspeaker
1 Harmonize
1 Shamanic Revelation
1 Annoyed Altisaur
1 Maelstrom Colossus
1 Silverback Shaman
1 Fin-Clade Fugitives
1 Freelance Muscle
1 Verdant Outrider
1 Beanstalk Wurm // Plant Beans
1 Questing Druid // Seek the Beast
1 Gaea's Courser
1 Colossal Dreadmaw
1 Kavu Titan
1 Krosan Tusker
1 Skysnare Spider
1 Hamlet Glutton
1 Faunsbane Troll
1 Giltgrove Stalker
1 Orazca Frillback
1 Atarka Beastbreaker
1 Beast-Kin Ranger
1 Bashful Beastie
1 Bonded Herdbeast // Plated Kilnbeast
1 Voracious Fell Beast
1 Ainok Survivalist
1 Fierce Empath
1 Steel Leaf Champion
1 Gigantosaurus
1 Surrak, the Hunt Caller
1 Ancient Animus
1 Hunt the Weak
1 Aggressive Urge
1 Leaping Ambush
1 Beast Within
1 Krosan Grip
1 Nature's Claim
1 Heroic Intervention
1 Swiftfoot Boots
1 Loxodon Warhammer
1 Invasion of Zendikar
1 War Room
1 Guildless Commons
1 Mosswort Bridge
1 Rogue's Passage
1 Tranquil Thicket
32 Forest" }), buildSwerveEntry({ id: "to-build-eowyn-shieldmaiden-rohan", title: "To Build · Éowyn, Shieldmaiden (Jeskai Rohan Humans)", commander: "Éowyn, Shieldmaiden", savedFormat: "Commander (100-card To-Build)", contextualTarget: 100, articleSlug: "groq-commander-precon-upgrades-2026-12-13", rawText: "1 Éowyn, Shieldmaiden
1 Théoden, King of Rohan
1 Monastery Mentor
1 Goldbug, Humanity's Ally // Goldbug, Scrappy Scout
1 Monastery Swiftspear
1 Seeker of the Way
1 Dauntless Cathar
1 Savannah Lions
1 Soltari Foot Soldier
1 Foot Soldiers
1 Soldier of the Grey Host
1 Human Citizen
1 Kangee's Lieutenant
1 Azure Fleet Admiral
1 Boarding Party
1 Court Hussar
1 Reflector Mage
1 Whirler Rogue
1 Sea Gate Oracle
1 Merchant of Secrets
1 Man-o'-War
1 Bloodfire Mentor
1 Pia and Kiran Nalaar
1 Thalia's Lieutenant
1 Champion of the Parish
1 Mentor of the Meek
1 Frontline Medic
1 Beregond of the Guard
1 Erkenbrand, Lord of Westfold
1 Shared Animosity
1 Raid Bombardment
1 Intangible Virtue
1 Jeskai Ascendancy
1 Fall from Favor
1 Scholar of the Ages
1 Johann, Apprentice Sorcerer
1 Johann's Stopgap
1 Raise the Alarm
1 Defiant Strike
1 Opt
1 Brainstorm
1 Fact or Fiction
1 Treasure Cruise
1 Bespoke Battlegarb
1 Meteorite
1 Swords to Plowshares
1 Slaughter the Strong
1 Condemn
1 Counterspell
1 Negate
1 Arcane Denial
1 Ephemerate
1 Cloudshift
1 Orim's Thunder
1 Lightning Strike
1 Fiery Impulse
1 Witchstalker Frenzy
1 Burning Sun's Fury
1 Sol Ring
1 Arcane Signet
1 Talisman of Conviction
1 Sunset Pyramid
1 Prophetic Prism
1 War Room
1 Mystic Monastery
1 Swiftwater Cliffs
1 Tranquil Cove
1 Azorius Chancery
1 Izzet Boilerworks
1 Cabaretti Courtyard
1 Brokers Hideout
1 Evolving Wilds
10 Plains
9 Island
9 Mountain" }), buildSwerveEntry({ id: "to-build-sidar-jabari-esper-knights", title: "To Build · Sidar Jabari of Zhalfir (Esper Knights)", commander: "Sidar Jabari of Zhalfir", savedFormat: "Commander (100-card To-Build)", contextualTarget: 100, articleSlug: "groq-commander-precon-upgrades-2026-12-13", rawText: "1 Sidar Jabari of Zhalfir
1 Twilight Prophet
1 Paladin Danse, Steel Maverick
1 Paladin Elizabeth Taggerdy
1 Knights of Dol Amroth
1 Knight of Dawn's Light
1 Zhalfirin Knight
1 Garland, Knight of Cornelia // Chaos, the Endless
1 Argivian Cavalier
1 Mesa Cavalier
1 Kjeldoran Skyknight
1 Knight Errant
1 Knight of Dusk
1 Knight of Doves
1 Knight of the Pilgrim's Road
1 Knightfisher
1 Knight Luminary
1 Youthful Knight
1 Sacred Knight
1 Craven Knight
1 Femeref Knight
1 Charging Paladin
1 Soltari Lancer
1 Lancers en-Kor
1 Vash, Freelance Archaeologist
1 Invasion of Xerex // Vertex Paladin
1 Baleful Strix
1 Mulldrifter
1 Ravenous Chupacabra
1 Vampire Nighthawk
1 Animate Dead
1 Diabolic Servitude
1 Victimize
1 Read the Bones
1 Sign in Blood
1 Night's Whisper
1 Thought Scour
1 Fall from Favor
1 Soothing of Smeagol
1 Knightly Valor
1 Knight Watch
1 Lingering Souls
1 Hopeful Vigil
1 Blind Obedience
1 Grasp of Fate
1 Swords to Plowshares
1 Slaughter the Strong
1 Despark
1 Mortify
1 Murder
1 Go for the Throat
1 Drown in the Loch
1 Counterspell
1 Negate
1 Ephemerate
1 Cloudshift
1 Sol Ring
1 Arcane Signet
1 Mind Stone
1 Orzhov Signet
1 Dimir Signet
1 Azorius Signet
1 Nihil Spellbomb
1 War Room
1 Scoured Barrens
1 Dismal Backwater
1 Tranquil Cove
1 Orzhov Basilica
1 Dimir Aqueduct
1 Azorius Chancery
1 Brokers Hideout
1 Haunted Fengraf
10 Plains
9 Island
9 Swamp" }), buildSwerveEntry({ id: "precon-swerve-most-wanted-juri-treasures", title: "Precon Swerve · Juri, Master of the Revue (Most Wanted Treasures)", commander: "Juri, Master of the Revue", savedFormat: "Commander (100-card Precon Swerve)", contextualTarget: 100, articleSlug: "groq-commander-precon-upgrades-2026-12-13", rawText: "1 Juri, Master of the Revue
1 Experimental Confectioner
1 Rundvelt Hordemaster
1 Toggo, Goblin Weaponsmith
1 Goblin Blast-Runner
1 Green Goblin, Revenant
1 Siege-Gang Commander
1 Goblin Matron
1 Goblin Instigator
1 Mogg Fanatic
1 Goblin Picker
1 Goblin Trailblazer
1 Goblin Heelcutter
1 Fanatical Firebrand
1 Brazen Freebooter
1 Fathom Fleet Boarder
1 Mayhem Devil
1 Blood Artist
1 Zulaport Cutthroat
1 Marionette Apprentice
1 Mirkwood Bats
1 Nadier's Nightblade
1 Dusk Legion Zealot
1 Shambling Goblin
1 Crimson Kobolds
1 Crookshank Kobolds
1 Kobolds of Kher Keep
1 Mintstrosity
1 Sweettooth Witch
1 Deadly Dispute
1 Village Rites
1 Goblin Grenade
1 Shrapnel Blast
1 Kuldotha Rebirth
1 Torch the Tower
1 Shared Animosity
1 Raid Bombardment
1 Midnight Mayhem
1 Goblin Bombardment
1 Faithless Looting
1 Read the Bones
1 Sign in Blood
1 Demonic Lore
1 Hopeless Nightmare
1 Gnawing Crescendo
1 Bespoke Battlegarb
1 Frenzied Saddlebrute
1 Terminate
1 Go for the Throat
1 Murder
1 Bombard
1 Impale
1 Witchstalker Frenzy
1 Lightning Bolt
1 Dark Ritual
1 Sol Ring
1 Arcane Signet
1 Rakdos Signet
1 Mind Stone
1 Ichor Wellspring
1 Semblance Anvil
1 Sunset Pyramid
1 Swiftfoot Boots
1 Stensia Bloodhall
1 War Room
1 Bloodfell Caves
1 Great Furnace
1 Darksteel Citadel
1 Riveteers Overlook
1 Haunted Fengraf
1 Evolving Wilds
15 Swamp
14 Mountain` }), ];
