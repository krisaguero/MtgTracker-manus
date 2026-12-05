import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / "client/src/data/retroBattleBox2026.json"

def card(name, quantity=1):
    return {"quantity": quantity, "name": name, "proxy": False}

def group(label, entries):
    return {"label": label, "expected": sum(q for _, q in entries), "cards": [card(name, q) for name, q in entries]}

def bridge(commander, creatures, spells, basic):
    return {
        "commander": commander,
        "format": "Proposed mono-color Commander companion shell",
        "status": "Editorial bridge only · not an official decklist, legality claim, or inventory record",
        "groups": [
            group("Commander", [(commander, 1)]),
            group("Creatures", [(name, 1) for name in creatures]),
            group("Other spells", [(name, 1) for name in spells]),
            group("Lands", [(basic, 53)]),
        ],
    }

shells = [
    {
        "id": "mono-white-plainswalkers-muster",
        "name": "Plainswalkers' Muster",
        "subtitle": "Mono-white Soldiers and anthem pressure",
        "colorLabel": "Mono-white", "colors": ["W"], "archetype": "Go-wide aggro",
        "era": "Cross-era Soldier and anthem mix",
        "summary": "Make a board of Soldiers, reward coordinated attacks, and use clean white answers to keep the formation intact.",
        "engines": [("Raise the Alarm", "Adds two bodies at instant speed for formation payoffs."), ("Honor the Pure", "Turns a wide white board into a meaningful combat clock."), ("Captain of the Watch", "Closes the curve with Soldiers, vigilance, and a team-wide anthem.")],
        "commander": "Adeline, Resplendent Cathar", "basic": "Plains",
        "sixty": [("Elite Vanguard",4),("Doomed Traveler",4),("Raise the Alarm",4),("Precinct Captain",3),("Thalia, Heretic Cathar",2),("Field Marshal",3),("Captain of the Watch",2),("Cloudgoat Ranger",2),("Gideon's Lawkeeper",2),("Spear of Heliod",2),("Honor the Pure",3),("Swords to Plowshares",4),("Path to Exile",2),("Journey to Nowhere",2),("Day of Judgment",1)],
        "creatures": ["Recruitment Officer","Myrel, Shield of Argive","Hero of Bladehold","Brimaz, King of Oreskos","Cathar Commando","Mentor of the Meek","Welcoming Vampire","Field Marshal","Captain of the Watch","Cloudgoat Ranger","Knight-Captain of Eos","Darien, King of Kjeldor","Elspeth, Sun's Champion","Grand Abolisher","Selfless Spirit"],
        "spells": ["Raise the Alarm","Secure the Wastes","Swords to Plowshares","Path to Exile","Generous Gift","Return to Dust","Austere Command","Skullclamp","Heraldic Banner","Honor the Pure","Spear of Heliod","Reconnaissance","Martial Coup","Day of Judgment","White Sun's Zenith","Arcane Signet","Sol Ring","Smothering Tithe","Land Tax","Flawless Maneuver","Cathars' Crusade","Anointed Procession","Wrath of God","Teferi's Protection","Swiftfoot Boots","Lightning Greaves","Rally the Ranks","Intangible Virtue","Luminarch Ascension","Brave the Elements"],
    },
    {
        "id": "mono-blue-tides-of-time", "name": "Tides of Time", "subtitle": "Mono-blue Wizards and tempo", "colorLabel": "Mono-blue", "colors": ["U"], "archetype": "Tempo / spells", "era": "Cross-era Island control", "summary": "Develop evasive threats, trade efficiently on the stack, and turn card selection into a late-game air force.",
        "engines": [("Delver of Secrets", "A cheap evasive threat that rewards a spell-dense shell."), ("Counterspell", "Keeps the opponent from converting a tempo loss into a stable board."), ("Talrand, Sky Summoner", "Turns spell velocity into evasive pressure.")],
        "commander": "Talrand, Sky Summoner", "basic": "Island",
        "sixty": [("Delver of Secrets",4),("Faerie Seer",4),("Merfolk Trickster",3),("Augur of Bolas",3),("Spellstutter Sprite",4),("Talrand, Sky Summoner",1),("Vendilion Clique",1),("Snapcaster Mage",2),("Counterspell",4),("Mana Leak",2),("Opt",4),("Preordain",2),("Unsummon",2)],
        "creatures": ["Baral, Chief of Compliance","Docent of Perfection","Murmuring Mystic","Naban, Dean of Iteration","Master of Waves","Sphinx of Jwar Isle","Archaeomancer","Solemn Simulacrum","Peregrine Drake","Trinket Mage","Vedalken Aethermage","Thassa, God of the Sea","Consecrated Sphinx","Torrential Gearhulk","Nezahal, Primal Tide"],
        "spells": ["Counterspell","Ponder","Preordain","Brainstorm","Cyclonic Rift","Rapid Hybridization","Reality Shift","Pongify","Swan Song","Arcane Denial","Negate","Dismiss","Fact or Fiction","Mystic Confluence","Dig Through Time","Treasure Cruise","Blue Sun's Zenith","Rhystic Study","Mystical Tutor","Long-Term Plans","Talrand's Invocation","Metallurgic Summonings","Propaganda","High Tide","Extraplanar Lens","Sol Ring","Arcane Signet","Mind Stone","Swiftfoot Boots","Lightning Greaves"],
    },
    {
        "id": "mono-black-grave-pact", "name": "Grave Pact", "subtitle": "Mono-black Zombies and attrition", "colorLabel": "Mono-black", "colors": ["B"], "archetype": "Tribal attrition", "era": "Cross-era graveyard pressure", "summary": "Trade creatures, recur the graveyard, and turn every sacrifice into a resource swing.",
        "engines": [("Gravecrawler", "A repeatable body for sacrifice and recursion."), ("Undead Warchief", "Makes the Zombie curve cheaper and more threatening."), ("Grave Pact", "Turns creature trades into a board-control engine.")],
        "commander": "Ayara, First of Locthwain", "basic": "Swamp",
        "sixty": [("Gravecrawler",4),("Carrion Feeder",3),("Diregraf Ghoul",4),("Cryptbreaker",3),("Relentless Dead",2),("Geralf's Messenger",3),("Lord of the Accursed",3),("Undead Warchief",3),("Fleshbag Marauder",3),("Gray Merchant of Asphodel",2),("Doom Blade",2),("Go for the Throat",2),("Sign in Blood",2)],
        "creatures": ["Gravecrawler","Carrion Feeder","Cryptbreaker","Blood Artist","Zulaport Cutthroat","Reassembling Skeleton","Ophiomancer","Mikaeus, the Unhallowed","Gray Merchant of Asphodel","Sheoldred, Whispering One","Endrek Sahr, Master Breeder","Pitiless Plunderer","Pawn of Ulamog","Yawgmoth, Thran Physician","Syr Konrad, the Grim"],
        "spells": ["Sol Ring","Arcane Signet","Charcoal Diamond","Jet Medallion","Grave Pact","Dictate of Erebos","Phyrexian Arena","Bolas's Citadel","Black Market","Skullclamp","Demonic Tutor","Victimize","Living Death","Patriarch's Bidding","Animate Dead","Reanimate","Unearth","Buried Alive","Dark Ritual","Cabal Ritual","Village Rites","Deadly Dispute","Read the Bones","Sign in Blood","Go for the Throat","Infernal Grasp","Feed the Swarm","Toxic Deluge","Damnation","Exsanguinate"],
    },
    {
        "id": "mono-red-ashes-and-bolts", "name": "Ashes and Bolts", "subtitle": "Mono-red burn and prowess", "colorLabel": "Mono-red", "colors": ["R"], "archetype": "Burn / tempo", "era": "Cross-era red spell suite", "summary": "Spend mana efficiently on direct damage, attack with spell-fueled threats, and finish before the opponent stabilizes.",
        "engines": [("Lightning Bolt", "The cleanest early answer and reach spell."), ("Monastery Swiftspear", "Converts every cheap noncreature spell into combat pressure."), ("Eidolon of the Great Revel", "Punishes low-cost spell chains from either player.")],
        "commander": "Torbran, Thane of Red Fell", "basic": "Mountain",
        "sixty": [("Monastery Swiftspear",4),("Ghitu Lavarunner",4),("Eidolon of the Great Revel",2),("Viashino Pyromancer",3),("Lightning Bolt",4),("Chain Lightning",4),("Shock",4),("Lava Spike",4),("Searing Blaze",3),("Skewer the Critics",4)],
        "creatures": ["Thermo-Alchemist","Kessig Flamebreather","Guttersnipe","Young Pyromancer","Goblin Rabblemaster","Hordeling Outburst","Chandra's Spitfire","Chandra, Torch of Defiance","Purphoros, God of the Forge","Impact Tremors","Solphim, Mayhem Dominus","Feldon of the Third Path","Embermaw Hellion","Neheb, the Eternal","Magus of the Wheel"],
        "spells": ["Sol Ring","Arcane Signet","Ruby Medallion","Mind Stone","Lightning Bolt","Chain Lightning","Lava Spike","Rift Bolt","Skewer the Critics","Searing Blaze","Abrade","Chaos Warp","Blasphemous Act","Vandalblast","Reforge the Soul","Wheel of Misfortune","Faithless Looting","Reckless Impulse","Light Up the Stage","Jeska's Will","Mana Geyser","Valakut Exploration","Outpost Siege","Underworld Breach","Past in Flames","Fling","Stoke the Flames","Fireblast","Sulfuric Vortex","Roiling Vortex"],
    },
    {
        "id": "mono-green-might-of-the-wild", "name": "Might of the Wild", "subtitle": "Mono-green ramp and stompy", "colorLabel": "Mono-green", "colors": ["G"], "archetype": "Ramp / creature midrange", "era": "Cross-era Forest pressure", "summary": "Accelerate mana, deploy oversized creatures, and use trample and fight effects to turn board presence into inevitability.",
        "engines": [("Llanowar Elves", "Moves the deck from setup to pressure a turn early."), ("Leatherback Baloth", "A high-power early body that makes combat matter."), ("Overrun", "Converts a wide board into a decisive finishing attack.")],
        "commander": "Yeva, Nature's Herald", "basic": "Forest",
        "sixty": [("Llanowar Elves",4),("Elvish Mystic",4),("Arbor Elf",3),("Leatherback Baloth",4),("Strangleroot Geist",3),("Steel Leaf Champion",3),("Elder Gargaroth",2),("Thragtusk",2),("Acidic Slime",2),("Garruk's Companion",3),("Cultivate",4),("Rampant Growth",2),("Overrun",2)],
        "creatures": ["Llanowar Elves","Elvish Mystic","Arbor Elf","Elvish Visionary","Reclamation Sage","Acidic Slime","Eternal Witness","Wood Elves","Farhaven Elf","Seedborn Muse","Avenger of Zendikar","Craterhoof Behemoth","Terastodon","Beast Whisperer","Kogla, the Titan Ape"],
        "spells": ["Sol Ring","Arcane Signet","Swiftfoot Boots","Lightning Greaves","Cultivate","Kodama's Reach","Rampant Growth","Nature's Lore","Three Visits","Skyshroud Claim","Explosive Vegetation","Harmonize","Return of the Wildspeaker","Guardian Project","The Great Henge","Garruk's Uprising","Tribute to the World Tree","Overrun","Overwhelming Stampede","Beast Within","Krosan Grip","Return to Nature","Ram Through","Vastwood Surge","Heroic Intervention","Asceticism","Song of the Dryads","Rishkar's Expertise","Regrowth","Beastmaster Ascension"],
    },
]

payload = json.loads(PATH.read_text())
existing = {deck["id"] for deck in payload}
for shell in shells:
    if shell["id"] in existing:
        continue
    deck = {key: shell[key] for key in ["id","name","subtitle","colorLabel","colors","archetype","era","summary","warnings","sourceTitle","engines"] if key in shell}
    deck["groups"] = [group("Creatures & Spells", shell["sixty"]), group("Lands", [(shell["basic"], 24)])]
    deck["commanderBridge"] = bridge(shell["commander"], shell["creatures"], shell["spells"], shell["basic"])
    payload.append(deck)
PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
print(f"Curated decks now: {len(payload)}")
for shell in shells:
    deck = next(d for d in payload if d["id"] == shell["id"])
    total = sum(c["quantity"] for g in deck["groups"] for c in g["cards"])
    commander_total = sum(c["quantity"] for g in deck["commanderBridge"]["groups"] for c in g["cards"])
    print(deck["id"], "60-card:", total, "commander companion:", commander_total)
