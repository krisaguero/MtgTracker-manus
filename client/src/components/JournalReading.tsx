import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'wouter';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight,  Clock3, Layers3, List, MonitorPlay, ShoppingBag, TrendingUp } from 'lucide-react';
import { cardReference } from '@/lib/brawlDecks';
import { useDeckTuneTheme } from '@/contexts/DeckTuneThemeContext';
import { battleBoxReferences } from '@/lib/battleBoxStrategy';
import { MarketPostMarkdown } from './MarketPostMarkdown';
import { marketJournalWithEmbeds } from '@/lib/marketJournalEmbeds';
import './journal-reading.css';
import { JournalDecklistBlock } from '@/components/JournalDecklistBlock';
import { ReferralChip } from '@/components/ReferralChip';
import { PreconSwerveSeriesNav } from '@/components/PreconSwerveSeriesNav'; import { PERIOD_BATTLE_BOXES } from '@/data/periodBattleBoxes';

export type ReadingArticle = { slug: string; title: string; body: string; summary: string; category?: string; tags?: string[]; relatedSlugs?: string[]; series?: string; part?: number; commander?: string; decklists?: Array<{ label: string; downloadUrl: string; text: string; makesItHumCards?: string[] }> };
const features = {
  'welcome-to-magic-the-gathering': { label: 'First Steps · Magic Basics', icon: BookOpen, card: 'Sol Ring', href: '/card/Sol%20Ring', imageUrl: 'https://api.scryfall.com/cards/named?exact=Sol%20Ring&format=image&version=normal', takeaways: ['Lands turn into mana to pay for cards.', 'Creatures attack or block while spells change the situation.', 'Formats set the rules for the table.'], action: 'Explore Sol Ring', target: '/card/Sol%20Ring' },
  'your-first-mtg-deck-start-with-the-table': { label: 'First Steps · Choose a Format', icon: BookOpen, card: 'Sol Ring', href: '/card/Sol%20Ring', imageUrl: 'https://api.scryfall.com/cards/named?exact=Sol%20Ring&format=image&version=normal', takeaways: ['Try a borrowed deck before you buy.', 'Compare 40-card Limited or Jumpstart, 60-card Constructed, and 100-card Commander.', 'Use the Battle Box shelf to see different two-player plans.'], action: 'Compare Battle Box decks', target: '/battle-box' },
  'simple-mtg-collection-management-for-beginners': { label: 'Collection Management · Sort, Store, Scan', icon: BookOpen, card: 'Treasure Vault', href: '/card/Treasure%20Vault', imageUrl: 'https://api.scryfall.com/cards/named?exact=Treasure%20Vault&format=image&version=normal', takeaways: ['Start with deck cards, visible favorites, and everything else.', 'Choose one sorting label you can keep using.', 'Scan a small test stack after your physical system is consistent.'], action: 'Explore ManaBox', target: 'https://manabox.app/' },
  'mtg-boosters-vs-singles-for-new-players': { label: 'Budget & Buying · Packs vs Singles', icon: ShoppingBag, card: 'Booster Tutor', href: '/card/Booster%20Tutor', imageUrl: 'https://api.scryfall.com/cards/named?exact=Booster%20Tutor&format=image&version=normal', takeaways: ['Choose boosters for surprise or a shared Limited game.', 'Choose singles when you know the card you need.', 'Set a comfortable hobby budget before browsing.'], action: 'Compare Battle Box decks', target: '/battle-box' },
  'find-your-mtg-playstyle-and-build-a-friendly-pod': { label: 'Playstyles & Pods · Friendly Tables', icon: BookOpen, card: 'Command Tower', href: '/card/Command%20Tower', imageUrl: 'https://api.scryfall.com/cards/named?exact=Command%20Tower&format=image&version=normal', takeaways: ['Try different play patterns with borrowed or Battle Box decks.', 'Agree on format, pace, and expectations before a multiplayer game.', 'Keep trades mutual and easy to decline.'], action: 'Browse the Battle Box shelf', target: '/battle-box' },
  'alesha-as-a-switchboard-five-whacky-routes-through-one-friends-brew': { label: 'Commander · Alesha Connector', icon: Layers3, card: 'Alesha, Who Smiles at Death', href: '/card/Alesha%2C%20Who%20Smiles%20at%20Death', imageUrl: 'https://api.scryfall.com/cards/named?exact=Alesha%2C%20Who%20Smiles%20at%20Death&format=image&version=normal', takeaways: ['Five distinct AI-assisted experiments branch from one original brew.', 'Each private branch keeps its own five-card swap list and 100-card proposal.', 'The original Deckbox record stays separate and unchanged.'], action: 'Open the private style matrix', target: '/private-deck-brewery/1566332' },
    'groq-versus-m25-rix-tmnt-woe': { label: 'Battle Box · Groq Versus', icon: Layers3, card: 'Sharae of Numbing Depths', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Sharae%20of%20Numbing%20Depths&format=image&version=normal', takeaways: ['Four paired 60-card Versus matchups across M25, Rivals of Ixalan, TMNT, and Wilds of Eldraine.', 'Locked to 36 spells + 24 lands using 100% scanned ManaBox and Deckbox copies.'], action: 'Open Battle Box', target: '/battle-box' },
  // adding missing covers 
    'groq-commander-precon-upgrades-2026-12-13': { label: 'Precon Upgrades · Groq Tune', icon: Layers3, card: 'Jean-Luc Picard, Luminary', href: '/deck-gallery/precon-trc-federation-fleet', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Jean-Luc%20Picard%2C%20Luminary&format=image&version=normal', takeaways: ['Ran openai/gpt-oss-120b against 6 Star Trek Commander decks and 4 owned precons.', 'Validated color identity, singleton rules, and stock cuts across 10 4-for-4 upgrade paths.'], action: 'Open Federation Fleet Precon', target: '/deck-gallery/precon-trc-federation-fleet' },
  'groq-surplus-forge-10-decks': { label: 'Battle Box · Groq Surplus Forge', icon: Layers3, card: 'Teferi, Temporal Archmage', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Teferi%2C%20Temporal%20Archmage&format=image&version=normal', takeaways: ['Ten 60-card Battle Box decks forged from surplus bulk commons and uncommons.', 'Includes Teferi, Temporal Archmage and balanced kitchen-table archetypes.'], action: 'Open Battle Box', target: '/battle-box' },
  'story-driven-precon-swerves-2026-tech': { label: 'Commander Precon Swerve', icon: Layers3, card: 'Yidris, Maelstrom Wielder', href: '/card/Yidris%2C%20Maelstrom%20Wielder', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Yidris%2C%20Maelstrom%20Wielder&format=image&version=normal', takeaways: ['Collides classic C13-C18 Commander precons with 2026 set mechanics.', 'Pairs complementary themes without losing original deck identity.'], action: 'View Yidris Card & Pricing', target: '/card/Yidris%2C%20Maelstrom%20Wielder' },
  'daily-precon-upgrade-radar-2026-12-12': { label: 'Precon Upgrade Desk', icon: Layers3, card: 'Bedrock Tortoise', href: '/deck-gallery/precon-tdc-abzan-armor', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Bedrock%20Tortoise&format=image&version=normal', takeaways: ['Flags penny-pincher upgrades for Abzan Armor and Dance of the Elements.', 'Keeps Peer Through Time + Nauctis on a wait-for-release watch.'], action: 'Open Abzan Armor Precon', target: '/deck-gallery/precon-tdc-abzan-armor' },
'format-hopper-gauntlet-60-card': { label: 'Battle Box · Format Hopper', icon: Layers3, card: "Maze's End", href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Maze%27s%20End&format=image&version=normal', takeaways: ['Five 60-card decks spanning Old-School Black Vise to Biovisionary Maze.', 'Built as a 300-card kitchen-table time machine on the Battle Box shelf.'], action: 'Open Battle Box', target: '/battle-box' },
'c17-brawlternative-oddballs': { label: 'Battle Box · C17 Brawlternative', icon: Layers3, card: 'Arahbo, Roar of the World', href: '/card/Arahbo%2C%20Roar%20of%20the%20World', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Arahbo%2C%20Roar%20of%20the%20World&format=image&version=normal', takeaways: ['Keeps Dragons and Vampires sealed while Cats and Wizards hit the table.', 'Turns Feline Ferocity and Arcane Wizardry into 60-card Brawl-ternatives.'], action: 'View Arahbo Card & Pricing', target: '/card/Arahbo%2C%20Roar%20of%20the%20World' },
'jank-tank-time-warp': { label: 'Battle Box · Jank Tank', icon: Layers3, card: 'Quicksilver Dagger', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Quicksilver%20Dagger&format=image&version=normal', takeaways: ['Pairs Horseshoe Crab and Quicksilver Dagger pingers with Wilds of Eldraine Roles.', 'Turns draft chaff and Unearth loops into 60-card Battle Box games.'], action: 'Open Battle Box', target: '/battle-box' },
'clancey-remote-duel-box': { label: 'Battle Box · Remote Duel', icon: Layers3, card: 'Trading Post', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Trading%20Post&format=image&version=normal', takeaways: ['Turns duplicate commons and bulk rares into balanced 60-card jank lists.', 'Pairs SpellTable remote nights with Type 4 and Pai Gow mini-games.'], action: 'Open Battle Box', target: '/battle-box' },
'khans-tarkir-battle-box': { label: 'Battle Box · Khans of Tarkir', icon: Layers3, card: 'Siege Rhino', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Siege%20Rhino&format=image&version=normal', takeaways: ['Turns Khans of Tarkir clan charms, morphs, and gain-lands into five 60-card wedge decks.', 'Showcases Abzan, Jeskai, Sultai, Mardu, and Temur head-to-head.'], action: 'Open Battle Box', target: '/battle-box' },
'invasion-block-battle-box': { label: 'Battle Box · Invasion Block', icon: Layers3, card: 'Fact or Fiction', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Fact%20or%20Fiction&format=image&version=normal', takeaways: ['Rebuilds 2000-2001 Invasion, Planeshift, and Apocalypse split cards and kicker spells.', 'Designed as a balanced 60-card multicolor time capsule.'], action: 'Open Battle Box', target: '/battle-box' },
'magic-origins-battle-box': { label: 'Battle Box · Magic Origins', icon: Layers3, card: 'Hangarback Walker', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Hangarback%20Walker&format=image&version=normal', takeaways: ['Highlights Renown curves, Thopter tokens, and Spell Mastery control plans.', 'Turns Origins draft workhorses into fast 60-card Battle Box skirmishes.'], action: 'Open Battle Box', target: '/battle-box' },
'masters-25-battle-box': { label: 'Battle Box · Masters 25', icon: Layers3, card: 'Squadron Hawk', href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Squadron%20Hawk&format=image&version=normal', takeaways: ['Brings watermark nostalgia from Masters 25 back to the kitchen table.', 'Features Squadron Hawk, Man-o-War, Unearth, and Horseshoe Crab loops.'], action: 'Open Battle Box', target: '/battle-box' },
'wilds-of-eldraine-battle-box': { label: 'Battle Box · Wilds of Eldraine', icon: Layers3, card: "Imodane's Recruiter", href: '/battle-box', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Imodane%27s%20Recruiter&format=image&version=normal', takeaways: ['Turns WOE Role tokens, Bargain fodder, and Adventures into 60-card decks.', 'Built from draft stacks of Imodane Recruiter and Hopeless Nightmare.'], action: 'Open Battle Box', target: '/battle-box' },
  'remote-play-shuffle-tests': {
    label: 'Choose your table', icon: MonitorPlay, card: 'The Wise Mothman',
    href: '/brawl-box/the-wise-mothman',
    takeaways: ['Pick a webcam, browser, or digital-client table.', 'Copy or download a list, then review the import.', 'Test opening hands before buying physical cards.'],
    action: 'Explore the Brawlternative shelf', target: '/brawl-box',
  },
  'brawlternative-shelf-roundup': {
    label: 'Find your next brew', icon: Layers3, card: 'The Wise Mothman',
    href: '/brawl-box/the-wise-mothman',
    takeaways: ['Seven distinct custom 60-card Commander previews.', 'Three editorial finishes keep submitted lists intact.', 'Read the plan, export the list, then test the matchup.'],
    action: 'Browse all seven decks', target: '#deck-library',
  },
  'battle-box-october-17-recap': {
    label: 'Build a game night', icon: Layers3, card: 'Cavalcade of Calamity',
    href: '/battle-box/goblin-cavalcade',
    takeaways: ['Nine shared 60-card decks, each with its own game plan.', 'The build record and new deck pages have distinct dates.', 'Check source warnings and agree on house rules first.'],
    action: 'Choose a Battle Box deck', target: '#deck-library',
  },
  'commanders-100-percent-worth-building-around': {
    label: 'Watch, then build', icon: MonitorPlay, card: 'Sakiko, Mother of Summer',
    href: '/card/Sakiko%2C%20Mother%20of%20Summer',
    imageUrl: 'https://i.ytimg.com/vi/9Zg1zAsXsQ8/hqdefault.jpg',
    takeaways: ['Seven chaptered commanders with distinct build-around constraints.', 'Short video excerpts are labeled capture notes, not certified transcript quotes.', 'Open each card profile and test the plan before buying into it.'],
    action: 'Open the Commander Library', target: '/commander',
  },
  'simple-builds-that-dominate-your-playgroup': {
    label: 'Simple build showcase', icon: MonitorPlay, card: 'Jasmine Boreal of the Seven',
    href: '/card/Jasmine%20Boreal%20of%20the%20Seven',
    imageUrl: 'https://i.ytimg.com/vi/x8KK0-U8FAc/hqdefault.jpg',
    takeaways: ['Eight commander showcases from the video and its retrieved captions.', 'Each section reduces the deck to a short, testable set of jobs.', 'Quoted excerpts include timestamps and link back to the original video.'],
    action: 'Browse the Commander Library', target: '/commander',
  },
  'eight-simple-commander-deck-blueprints': {
    label: 'Build the shells', icon: Layers3, card: 'Jasmine Boreal of the Seven',
    href: '/card/Jasmine%20Boreal%20of%20the%20Seven',
    imageUrl: 'https://i.ytimg.com/vi/x8KK0-U8FAc/hqdefault.jpg',
    takeaways: ['Eight practical construction briefs rather than copied decklists.', 'Opening-hand tests, closing plans, and failure modes for every commander.', 'Use the briefs as a starting point, then tune for your collection and table.'],
    action: 'Start in the Commander Library', target: '/commander',
  },
  'invisible-woman-build-the-wall': {
    label: 'Fantastic Four upgrade desk', icon: Layers3, card: 'Invisible Woman',
    href: '/card/Invisible%20Woman', imageUrl: 'https://api.scryfall.com/cards/named?exact=Invisible%20Woman&format=image&version=normal',
    takeaways: ['Build Invisible Woman as defensive spellslinger tokens, not generic four-color value.', 'Start with cheap interaction, token engines, and High Alert before premium doublers.', 'Import the full ManaBox export before treating any card as a confirmed buy.'],
    action: 'Open Invisible Woman Deck Plan', target: '/precon-portfolio/plan/invisible-woman-focused',
  },
  'commander-precon-swerve-eclipsed-perfection': { label: 'Commander Precon Swerve · Part 1', icon: Layers3, card: "Atraxa, Praetors' Voice", href: "/card/Atraxa%2C%20Praetors'%20Voice", imageUrl: 'https://api.scryfall.com/cards/named?exact=Atraxa%2C%20Praetors%27%20Voice&format=image&version=normal', takeaways: ['Build Atraxa around -1/-1 counter proliferate instead of generic superfriends.', 'Pair Midnight Banshee and Necroskitter to steal opposing creatures every upkeep.', 'Use Contagion Engine to double-proliferate the entire table at once.'], action: 'View Atraxa Card & Pricing', target: "/card/Atraxa%2C%20Praetors'%20Voice" },
    'commander-precon-swerve-warp-drive-superiority': { label: 'Commander Precon Swerve · Part 2', icon: Layers3, card: 'Breya, Etherium Shaper', href: '/card/Breya%2C%20Etherium%20Shaper', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Breya%2C%20Etherium%20Shaper&format=image&version=normal', takeaways: ['Swerve Breya from generic combo into a four-color Vehicle and artifact-tap engine.', 'Crew Parhelion II and Shorikai with Servo tokens while keeping Breya up for interaction.', 'Chain Displacer Kitten and Cyberdrive Awakener for explosive artifact finishes.'], action: 'View Breya Card & Pricing', target: '/card/Breya%2C%20Etherium%20Shaper' },
    'commander-precon-swerve-scrapyard-relics-redshift': { label: 'Commander Precon Swerve · Part 3', icon: Layers3, card: 'Osgir, the Reconstructor', href: '/card/Osgir%2C%20the%20Reconstructor', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Osgir%2C%20the%20Reconstructor&format=image&version=normal', takeaways: ['Turn Osgir into a Boros artifact-reanimator engine that doubles your best mana rocks and threats.', 'Loop Cursed Mirror, Daretti, and Goblin Welder to generate hasty artifact copies every turn.', 'Close games with Alibou, Ancient Witness burn triggers off tapped artifact boards.'], action: 'View Osgir Card & Pricing', target: '/card/Osgir%2C%20the%20Reconstructor' },
    'commander-precon-swerve-brawlternative-frontier': { label: 'Commander Precon Swerve · Part 4', icon: Layers3, card: 'Marath, Will of the Wild', href: '/card/Marath%2C%20Will%20of%20the%20Wild', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Marath%2C%20Will%20of%20the%20Wild&format=image&version=normal', takeaways: ['Use Marath as a Naya counter-engine and toolbox ping commander.', 'Stack Hardened Scales and Conclave Mentor to multiply +1/+1 counter conversions.', 'Equip Basilisk Collar and ramp with Bloom Tender to control the board at instant speed.'], action: 'View Marath Card & Pricing', target: '/card/Marath%2C%20Will%20of%20the%20Wild' },
    'commander-precon-swerve-c14-mono-color-showdown': { label: 'Commander Precon Swerve · Part 5', icon: Layers3, card: 'Nahiri, the Lithomancer', href: '/card/Nahiri%2C%20the%20Lithomancer', imageUrl: 'https://api.scryfall.' + 'com/cards/named?exact=Nahiri%2C%20the%20Lithomancer&format=image&version=normal', takeaways: ['Pit Nahiri mono-white Equipment tempo against Ob Nixilis mono-black Demon value.', 'Pair Puresteel Paladin and Hammer of Nazahn to cheat equip costs on every threat.', "Convert life total into top-deck velocity with K'rrik and Bolas's Citadel."], action: 'View Nahiri Card & Pricing', target: '/card/Nahiri%2C%20the%20Lithomancer' },
  'typa-restock-alerts-reality-fracture': {
    label: 'Restock desk · FOMO control', icon: MonitorPlay, card: 'TYPA restock alerts',
    href: 'https://apps.apple.com/app/id6744125469', imageUrl: 'https://api.scryfall.com/cards/named?exact=Fractured%20Identity&format=image&version=normal',
    takeaways: ['Use a small, budget-approved watchlist instead of tracking every trending product.', 'A restock alert is an availability signal, not proof that the price is good.', 'The Reality Fracture bundle example shows how a focused alert can turn into a real find.'],
    action: 'Open TYPA on the App Store', target: 'https://apps.apple.com/app/id6744125469',
  },
  'star-trek-adventure-deck-building-2026-11-10': {
    label: 'Star Trek adventure deck lab', icon: Layers3, card: 'The Borg Queen',
    href: '/market-watch#precon-market-signals-heading', imageUrl: 'https://api.scryfall.com/cards/named?exact=The%20Borg%20Queen&format=image&version=normal',
    takeaways: ['Four Star Trek missions stay distinct instead of becoming one shared-staple pile.', 'The Campaign Box and Brawlternative Box remain separate construction layers.', 'Wait for release-week supply before buying speculative Star Trek singles.'],
    action: 'Open the Star Trek market watch', target: '/market-watch',
  },
  'deckbox-decks-visual-archive-2026-11-10': {
    label: 'Deckbox public archive', icon: BookOpen, card: 'Delraich',
    href: '/battle-box/deckbox/deck-black-grave-delrach-sac', imageUrl: 'https://api.scryfall.com/cards/named?exact=Delraich&format=image&version=normal',
    takeaways: ['Six saved lists remain inspectable as source records.', 'Public rows and card roles do not expose private ownership or ManaBox data.', 'Open each list to review categories, quantities, and the downloadable source copy.'],
    action: 'Open the Deckbox archive', target: '/battle-box',
  },
  'precon-upgrade-market-radar-2026-11-10': {
    label: 'Precon market desk', icon: TrendingUp, card: "Primevals' Glorious Rebirth",
    href: '/market-watch#precon-market-signals-heading', imageUrl: 'https://api.scryfall.com/cards/named?exact=Primevals%27%20Glorious%20Rebirth&format=image&version=normal',
    takeaways: ['Each signal connects a precon, commander, bottleneck, and direct add/cut.', 'Buy for play, wait for supply, watch, and leave-alone postures stay separate.', 'Dated prices are observations, not live quotes or investment advice.'],
    action: 'Open the precon signal module', target: '/market-watch#precon-market-signals-heading',
  },
  'star-trek-before-launch-market-watch-2026-11-07': {
    label: 'Star Trek release watch', icon: TrendingUp, card: 'The Borg Queen',
    href: '/market-report/star-trek-market-watch-2026-11-07', imageUrl: 'https://api.scryfall.com/cards/named?exact=The%20Borg%20Queen&format=image&version=normal',
    takeaways: ['A dated pre-release baseline for the Star Trek Commander launch.', 'Reported listing moves remain separate from completed-sale evidence.', 'Wait for release-week supply and depth before buying speculative singles.'],
    action: 'Open the dated release watch', target: '/market-report/star-trek-market-watch-2026-11-07',
  },
  'star-trek-potential-movers-play-first-2026-11-08': {
    label: 'Star Trek potential movers', icon: TrendingUp, card: "Jhoira's Familiar",
    href: '/market-report/star-trek-potential-movers-2026-11-08', imageUrl: 'https://api.scryfall.com/cards/named?exact=Jhoira%27s%20Familiar&format=image&version=normal',
    takeaways: ['Separates deck-fit cards from adjacent research and unverified price narratives.', 'Uses a shared-copy tray instead of assuming four copies are needed.', 'The provisional basket is a play plan, not a buy recommendation.'],
    action: 'Open the potential-mover radar', target: '/market-report/star-trek-potential-movers-2026-11-08',
  },
  'star-trek-campaign-and-brawlternative-resource-guide-2026-11-10': {
    label: 'Star Trek resource desk', icon: Layers3, card: 'General Chang, Cold Warrior',
    href: '/star-trek-campaign-box', imageUrl: 'https://api.scryfall.com/cards/named?exact=General%20Chang%2C%20Cold%20Warrior&format=image&version=normal',
    takeaways: ['Campaign Box and Brawlternative Box remain separate construction layers.', 'Official precon, proxy, sealed, and scanned-card records do not merge.', 'Use the guide as a handoff between the public resource pages.'],
    action: 'Open the Campaign Box', target: '/star-trek-campaign-box',
  },
  'star-trek-four-missions-deck-idea-2026-11-10': {
    label: 'Star Trek four-mission clinic', icon: Layers3, card: 'Tireless Provisioner',
    href: '/market-report/star-trek-deck-idea-2026-11-10', imageUrl: 'https://api.scryfall.com/cards/named?exact=Tireless%20Provisioner&format=image&version=normal',
    takeaways: ['Federation, Borg, Landing Party, and Klingon Fury keep distinct jobs.', 'Shared bridge cards are allocated after playtesting, not duplicated by default.', 'The market layer helps time a purchase without defining the deck.'],
    action: 'Open the four-mission clinic', target: '/market-report/star-trek-deck-idea-2026-11-10',
  },
  'precon-swerve-roberts-plague-of-locusts': {
    label: 'Precon swerve · swarm engine', icon: TrendingUp, card: 'The Locust God',
    href: '/deck-gallery/deck-locust-s-locusts-robogles-build', imageUrl: 'https://api.scryfall.com/cards/named?exact=The%20Locust%20God&format=image&version=normal',
    takeaways: ['Card draw becomes an army of hasty flying Insects.', 'Portable staples keep the theme intact instead of flattening it into generic Izzet value.', 'Open the preserved Robogles list before treating the article as an upgrade guide.'],
    action: 'Open the Locust’s Locusts decklist', target: '/deck-gallery/deck-locust-s-locusts-robogles-build',
  },
  'precon-swerve-breya-scrap-to-lethal': {
    label: 'Precon swerve · artifact combo', icon: Layers3, card: 'Breya, Etherium Shaper',
    href: '/deck-gallery/deck-breya-facts-robogles-build', imageUrl: 'https://api.scryfall.com/cards/named?exact=Breya%2C%20Etherium%20Shaper&format=image&version=normal',
    takeaways: ['The Robogles source remains a 60-card WIP, not an invented Commander list.', 'Altars, recursion, and tutors define the Scrap to Lethal pipeline.', 'Compare the source WIP with the separate Breya Facts archive record.'],
    action: 'Open the Breya source decklist', target: '/deck-gallery/deck-breya-facts-robogles-build',
  },
  'star-trek-spoiler-season-movers-2026-11-11': {
    label: 'Star Trek spoiler-season desk', icon: TrendingUp, card: 'Unexpected Windfall',
    href: '/market-watch#star-trek-upgrade-radar-heading', imageUrl: 'https://api.scryfall.com/cards/named?exact=Unexpected%20Windfall&format=image&version=normal',
    takeaways: ['Separates confirmed historical movers from unverified Star Trek synergy theses.', 'Maps artifact, landfall, combat, and energy questions to all four deck clinics.', 'Keeps the release-week posture at watch until lists and supply are verified.'],
    action: 'Open the Star Trek spoiler radar', target: '/market-watch#star-trek-upgrade-radar-heading',
  },
  'precon-upgrade-radar-2026-11-11': {
    label: 'Precon upgrade desk · November 11', icon: TrendingUp, card: "Sythis, Harvest's Hand",
    href: '/precon-upgrades?deck=adaptive-enchantment', imageUrl: 'https://api.scryfall.com/cards/named?exact=Sythis%2C%20Harvest%27s%20Hand&format=image&version=normal',
    takeaways: ['Estrid gets a strict sub-$50 upgrade path with a $3.08 observed two-card package.', 'Calling All Angels stays on a wait-for-supply posture until Foundations is open.', 'Exact printing, shipping, and completed-sale checks remain required.'],
    action: 'Open the precon upgrade desk', target: '/precon-upgrades?deck=adaptive-enchantment',
  },
  'borg-cube-22489-cards-zero-dollar-commander': { label: 'Commander upgrade · $0 inventory build', icon: Layers3, card: 'Portal to Phyrexia', href: '/deck-gallery/borg-cube-zero-dollar-collective', imageUrl: 'https://api.scryfall.com/cards/named?exact=Portal%20to%20Phyrexia&format=image&version=normal', takeaways: ['Assembles a 100-card Borg Cube Commander list for $0 out-of-pocket from an indexed collection.', 'Combines Unwinding Clock and Clock of Omens to untap key artifacts every turn and fuel a relentless assimilation loop.', 'Uses an 8-card swap rule to pivot cleanly between Bracket 2.0 casual pods and Bracket 4.0 high-power tables.'], action: 'Open 100-Card Borg Cube Deck', target: '/deck-gallery/borg-cube-zero-dollar-collective' },
  'fallout-wasteland-battle-box-precon-swerve-2026-11-12': {
    label: 'Fallout Battle Box swerve', icon: Layers3, card: 'The Master, Transcendent',
    href: '/pip', imageUrl: 'https://api.scryfall.com/cards/named?exact=The%20Master%2C%20Transcendent&format=image&version=normal',
    takeaways: ['Compresses Mutant Menace and Science! into a proposed 60-card closed ecosystem.', 'Keeps Rad-Aggro and Brotherhood Control separate instead of inventing one blended list.', 'Treats thematic playsets as test requirements, not verified market buys.'],
    action: 'Open the Fallout set index', target: '/pip',
  }, 'star-trek-mtg-zero-cut-battle-box-commander-guide': { label: 'Battle Box · Star Trek Guide', icon: TrendingUp, card: 'Command Tower', href: '/battle-box', imageUrl: 'https://api.scryfall.com/cards/named?exact=Command%20Tower&format=image&version=normal', takeaways: ['Zero-cut commander guide for the Star Trek Battle Box.', 'Compare decklists and track live card prices in Battle Box.'], action: 'Open Battle Box', target: '/battle-box', },

  'from-manus-to-cue-to-gemini-freebuff-how-decktune-was-built': { label: 'Build Story · DeckTune workflow', icon: Layers3, card: 'Sol Ring', href: '/roadmap', imageUrl: 'https://api.scryfall.com/cards/named?exact=Sol%20Ring&format=image&version=normal', takeaways: ['The build moved from Manus to Cue, then Gemini plus Cue, then Gemini plus Freebuff with GitHub and Vercel.', 'Draft pull requests and preview builds keep every change reviewable before merge.', 'Privacy rules and source dates stayed the same across every tool change.'], action: 'Open the roadmap', target: '/roadmap' },
  'nauctis-casual-tables-preview': { label: 'Precon & Set Watch · Nauctis', icon: Layers3, card: 'Arixmethes, Slumbering Isle', href: '/card/Arixmethes%2C%20Slumbering%20Isle', imageUrl: 'https://api.scryfall.com/cards/named?exact=Arixmethes%2C%20Slumbering%20Isle&format=image&version=normal', artistCredit: 'Dimitar Marinski', takeaways: ['Four confirmed Commander deck identities offer distinct table plans.', 'Wait for official decklists before planning swaps.', 'Use the release schedule to follow the set without rushing into purchases.'], action: 'Read the Nauctis preview', target: '/blog/nauctis-casual-tables-preview' },
  'why-bigger-graveyards-make-better-games': { label: 'Kitchen Table Mechanics · Graveyard', icon: Layers3, card: 'Living Death', href: '/card/Living%20Death', imageUrl: 'https://api.scryfall.com/cards/named?exact=Living%20Death&format=image&version=normal', artistCredit: 'Mark Winters', takeaways: ['Graveyard plans can give a table a way back after a board wipe.', 'Match the deck’s plan and power to group expectations.', 'Reanimation is a story and timing choice, not only a speed contest.'], action: 'Read the graveyard guide', target: '/blog/why-bigger-graveyards-make-better-games' },
  'sea-monster-rules-smooth-table-nights': { label: 'Rules Made Friendly · Sea Monsters', icon: Layers3, card: 'Whelming Wave', href: '/card/Whelming%20Wave', imageUrl: 'https://api.scryfall.com/cards/named?exact=Whelming%20Wave&format=image&version=normal', artistCredit: 'Slawomir Maniak', takeaways: ['Whales are not among Whelming Wave’s protected creature types.', 'Slinn Voda’s kicker only matters when the spell is cast and kicked.', 'Living Death resolves its three instructions in sequence.'], action: 'Read the sea-monster rules guide', target: '/blog/sea-monster-rules-smooth-table-nights' },
  'full-color-temporal-invaders-golgari-entropy': { label: 'Battle Box · Golgari Graveyard', icon: Layers3, card: 'Gurmag Angler', href: '/card/Gurmag%20Angler', imageUrl: 'https://api.scryfall.com/cards/named?exact=Gurmag%20Angler&format=image&version=normal', artistCredit: 'YW Tang', takeaways: ['Golgari brings graveyard recursion to a four-deck 60-card pod.', 'The matchups are hypotheses for testing, not completed results.', 'Play each matchup more than once before changing the lists.'], action: 'Read the Battle Box article', target: '/blog/full-color-temporal-invaders-golgari-entropy' },
};
export function readingFeature(slug: string) { return features[slug as keyof typeof features] as ((typeof features)[keyof typeof features] & { artistCredit?: string }) | undefined; }
export function readingMinutes(body: string) { return Math.max(1, Math.ceil(body.split(/\s+/).length / 220)); }
export function headingId(text: string) {
  const visibleText = text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1');
  return visibleText.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
}
export function articleSections(body: string) {
  return Array.from(body.matchAll(/^## (.+)$/gm)).map(match => ({ title: match[1], id: headingId(match[1]) }));
}

export const DECKTUNE_WOODCUT_COVERS: Record<string, { src: string; obsidianSrc?: string; alt: string }> = {
  'learn-magic-free-on-mtg-arena-before-buying-cards': {
    src: '/og/blog-part01-learn-magic-free-arena-woodcut.jpg',
    alt: 'DeckTune woodcut cover for Part 1: learning Magic for free on MTG Arena before buying cards',
  },
  'five-magic-playstyles-explained-arena-and-in-person': {
    src: '/og/blog-part02-five-playstyles-woodcut.jpg',
    alt: 'DeckTune woodcut cover for Part 2: five Magic playstyles explained for Arena and in-person play',
  },
  'from-screen-to-kitchen-table-digital-habits-vs-paper-magic': {
    src: '/og/blog-part03-screen-to-kitchen-table-woodcut.jpg',
    alt: 'DeckTune woodcut cover for Part 3: from screen to kitchen table, digital habits versus paper Magic',
  },
  'deal-7-to-game-night-test-any-deck-online-30-seconds': {
    src: '/og/blog-tool01-deal7-secretlair-4x3.jpg',
    obsidianSrc: '/og/blog-tool01-deal7-obsidian-dark-4x3.jpg',
    alt: 'DeckTune cover for the Deal 7 test tool guide',
  },
  'track-real-value-move-spares-echomtg-trademagic': {
    src: '/og/blog-tool02-value-trade-zine-light-4x3.jpg',
    obsidianSrc: '/og/blog-tool02-value-trade-secretlair-4x3.jpg',
    alt: 'DeckTune cover for value tracking and trading spare cards',
  },
  'print-cut-sleeve-playtest-before-you-buy-mtg-print': {
    src: '/og/blog-tool03-proxies-secretlair-4x3.jpg',
    obsidianSrc: '/og/blog-tool03-proxies-obsidian-dark-4x3.jpg',
    alt: 'DeckTune cover for printing and sleeving playtest proxies',
  },
  'from-manus-to-cue-to-gemini-freebuff-how-decktune-was-built': {
    src: '/og/blog-build01-decktune-zine-light-4x3.jpg',
    obsidianSrc: '/og/blog-build01-decktune-secretlair-4x3.jpg',
    alt: 'DeckTune cover for the DeckTune build story',
  },
};

export function woodcutCover(slug: string) {
  return DECKTUNE_WOODCUT_COVERS[slug];
}

export function ArticleCover({ slug, compact = false, article }: { slug: string; compact?: boolean; article?: ReadingArticle }) {
  const { theme } = useDeckTuneTheme();
  const woodcut = woodcutCover(slug);
  if (woodcut) {
    const coverSrc = theme === 'obsidian' && woodcut.obsidianSrc ? woodcut.obsidianSrc : woodcut.src;
    return (
      <figure className={`journal-cover journal-cover--art journal-cover--woodcut ${compact ? 'journal-cover--compact' : ''}`}>
        <div className="journal-cover-link">
          <img
            src={coverSrc}
            alt={woodcut.alt}
            width="1152"
            height="864"
            loading={compact ? 'lazy' : 'eager'}
            className="object-cover"
          />
        </div>
        <figcaption>
          <span>DeckTune Field Guide · Woodcut cover</span>
          <Link href={`/blog/${slug}`}>{article?.title ?? 'Read the field guide'} <ArrowRight size={14} aria-hidden="true" /></Link>
        </figcaption>
      </figure>
    );
  }
  const feature = readingFeature(slug);
  if (!feature) { const primaryCommander = article?.commander?.split(/\s+vs\.?\s+/i)[0]?.trim(); if (!primaryCommander) return null; const imageUrl = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(primaryCommander)}&format=image&version=normal`; const cardHref = `/card/${encodeURIComponent(primaryCommander)}`; const image = <img src={imageUrl} alt={primaryCommander} width="488" height="680" loading={compact ? 'lazy' : 'eager'} />; return <figure className={`journal-cover ${compact ? 'journal-cover--compact' : ''} journal-cover--commander`}><Link href={cardHref} aria-label={`Explore ${primaryCommander}`} className="journal-cover-link">{image}</Link><figcaption><span>Primary commander · full card</span><Link href={cardHref}>{primaryCommander} <ArrowRight size={14} aria-hidden="true" /></Link>{cardReference(primaryCommander)?.oracleText && <p className="journal-cover-oracle"><strong>Oracle text</strong><br />{cardReference(primaryCommander)!.oracleText}</p>}<small>Card art and Oracle text via Scryfall · © Wizards of the Coast</small></figcaption></figure>; }
  const ref = journalCardImage(slug);
  if (!ref?.imageUrl) return null;
  const representativeCardArt = ['welcome-to-magic-the-gathering', 'your-first-mtg-deck-start-with-the-table', 'simple-mtg-collection-management-for-beginners', 'mtg-boosters-vs-singles-for-new-players', 'find-your-mtg-playstyle-and-build-a-friendly-pod', 'alesha-as-a-switchboard-five-whacky-routes-through-one-friends-brew', 'nauctis-casual-tables-preview', 'why-bigger-graveyards-make-better-games', 'sea-monster-rules-smooth-table-nights', 'full-color-temporal-invaders-golgari-entropy'].includes(slug);
  const artOnly = slug === 'battle-box-october-17-recap' || slug.startsWith('star-trek-') || representativeCardArt;
  const external = feature.href.startsWith('https://');
  const coverSrc = (artOnly ? ref.artUrl : ref.imageUrl)?.trim(); if (!coverSrc) return null; const image = <img src={coverSrc} alt={artOnly ? `Representative artwork for ${article?.title ?? feature.card}` : feature.card} width={artOnly ? '626' : '488'} height={artOnly ? '457' : '680'} loading={compact ? 'lazy' : 'eager'} />;
  return <figure className={`journal-cover ${compact ? 'journal-cover--compact' : ''} ${artOnly ? 'journal-cover--art' : 'journal-cover--commander'}`}>
    {external ? <a href={feature.href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${feature.card}`} className="journal-cover-link">{image}</a> : <Link href={feature.href} aria-label={`Explore ${feature.card}`} className="journal-cover-link">{image}</Link>}
    <figcaption><span>{artOnly ? (representativeCardArt ? 'Representative card artwork' : 'Representative deck artwork') : external ? 'User-supplied app evidence' : 'Primary commander · full card'}</span>{external ? <a href={feature.href} target="_blank" rel="noopener noreferrer">{feature.card} <ArrowRight size={14} aria-hidden="true" /></a> : <Link href={feature.href}>{feature.card} <ArrowRight size={14} aria-hidden="true" /></Link>}{!artOnly && !external && cardReference(feature.card)?.oracleText && <p className="journal-cover-oracle"><strong>Oracle text</strong><br />{cardReference(feature.card)!.oracleText}</p>}<small>{external ? 'Screenshot supplied by the author · app details linked to the App Store' : `${feature.artistCredit ? `Card art by ${feature.artistCredit} · ` : ''}Card art${artOnly ? '' : ' and Oracle text'} via Scryfall · © Wizards of the Coast`}</small></figcaption>
  </figure>;
}

export function journalCardImage(slug: string) {
  const feature = readingFeature(slug);
  if (!feature) return undefined;
  if ('imageUrl' in feature && feature.imageUrl) return { imageUrl: feature.imageUrl, artUrl: feature.imageUrl.replace(/version=normal/, 'version=art_crop'), artistCredit: 'artistCredit' in feature ? feature.artistCredit : undefined };
  const brawl = cardReference(feature.card);
  if (brawl) return { imageUrl: brawl.imageUrl ?? undefined, artUrl: brawl.artUrl ?? undefined };
  const battle = battleBoxReferences[feature.card];
  return battle ? { imageUrl: battle.image_uris?.normal, artUrl: battle.image_uris?.normal?.replace('/normal/', '/art_crop/') } : undefined;
}

const editorialSpotlights: Record<string, { heading: string; description: string; cards: { name: string; label: string; reason: string }[] }> = {
    'commander-precon-swerve-eclipsed-perfection': { heading: 'Commander & Engines · Eclipsed Perfection', description: 'Atraxa helms a -1/-1 counter proliferate engine built to shrink boards and steal opposing threats.', cards: [ { name: "Atraxa, Praetors' Voice", label: 'Commander', reason: 'Proliferates -1/-1 counters and loyalty at every end step.' }, { name: 'Midnight Banshee', label: 'Makes it hum', reason: 'Spreads -1/-1 counters across all nonblack creatures each upkeep.' }, { name: 'Necroskitter', label: 'Makes it hum', reason: 'Reanimates opposing creatures that die with -1/-1 counters under your control.' }, { name: 'Puppeteer Clique', label: 'Makes it hum', reason: 'Persists with -1/-1 counters that Atraxa and proliferate loops can reset.' }, { name: 'Contagion Engine', label: 'Makes it hum', reason: 'Loads -1/-1 counters onto an opponent’s board and double-proliferates.' } ] },
    'commander-precon-swerve-warp-drive-superiority': { heading: 'Commander & Engines · Warp Drive Superiority', description: 'Breya pilots a four-color Vehicle and artifact-blink shell powered by Servo crew and flicker loops.', cards: [ { name: 'Breya, Etherium Shaper', label: 'Commander', reason: 'Supplies Thopter bodies, removal, and life-swing reach from artifacts.' }, { name: 'Parhelion II', label: 'Makes it hum', reason: 'Top-end Vehicle finisher that turns tokens into flying Angel pressure.' }, { name: 'Shorikai, Genesis Engine', label: 'Makes it hum', reason: 'Draws cards and builds Pilot tokens to crew heavy Vehicles every turn.' }, { name: 'Displacer Kitten', label: 'Makes it hum', reason: 'Blinks Breya, mana rocks, and Vehicles whenever you cast noncreature spells.' }, { name: 'Cyberdrive Awakener', label: 'Makes it hum', reason: 'Turns noncreature artifacts and clues into a flying 4/4 alpha strike.' } ] },
    'commander-precon-swerve-scrapyard-relics-redshift': { heading: 'Commander & Engines · Scrapyard Relics Redshift', description: 'Osgir converts Boros graveyard recursion into doubled artifact value and tapped-artifact burn.', cards: [ { name: 'Osgir, the Reconstructor', label: 'Commander', reason: 'Sacs artifacts for value and creates token pairs from the graveyard.' }, { name: 'Cursed Mirror', label: 'Makes it hum', reason: 'Enters as a hasty clone of the best creature on the board, then loops via Osgir.' }, { name: 'Daretti, Scrap Savant', label: 'Makes it hum', reason: 'Filters draws and swaps small tokens for high-impact graveyard artifacts.' }, { name: 'Goblin Welder', label: 'Makes it hum', reason: 'Instant-speed artifact recursion engine for one red mana.' }, { name: 'Alibou, Ancient Witness', label: 'Makes it hum', reason: 'Turns tapped artifact armies into scry depth and direct combat burn.' } ] },
    'commander-precon-swerve-brawlternative-frontier': { heading: 'Commander & Engines · Brawlternative Frontier', description: 'Marath turns every Naya counter multiplier and deathtouch ping into modular board control.', cards: [ { name: 'Marath, Will of the Wild', label: 'Commander', reason: 'Converts mana and +1/+1 counters into damage, tokens, or extra counters at instant speed.' }, { name: 'Hardened Scales', label: 'Makes it hum', reason: 'Adds an extra +1/+1 counter on every Marath cast and counter placement.' }, { name: 'Basilisk Collar', label: 'Makes it hum', reason: 'Turns every 1-damage Marath ping into a deathtouch removal spell.' }, { name: 'Conclave Mentor', label: 'Makes it hum', reason: 'Redundant counter doubler that scales Marath loops and token lines.' }, { name: 'Bloom Tender', label: 'Makes it hum', reason: 'Taps for three Naya mana as soon as Marath hits the battlefield.' } ] },
    'commander-precon-swerve-c14-mono-color-showdown': { heading: 'Commanders & Engines · C14 Mono-Color Showdown', description: 'Nahiri mono-white Equipment tempo squares off against Ob Nixilis mono-black life-as-a-resource.', cards: [ { name: 'Nahiri, the Lithomancer', label: 'Commander', reason: 'Creates Kor tokens and cheats Equipment onto the battlefield for free.' }, { name: 'Ob Nixilis of the Black Oath', label: 'Commander', reason: 'Drains the table, builds Demon flyers, and converts life into cards.' }, { name: 'Puresteel Paladin', label: 'Makes it hum', reason: 'Turns every Equipment cast into a cantrip and grants free metalcraft equips.' }, { name: 'Hammer of Nazahn', label: 'Makes it hum', reason: 'Auto-attaches Equipment on entry and makes the equipped threat indestructible.' }, { name: "K'rrik, Son of Yawgmoth", label: 'Makes it hum', reason: 'Turns black mana pips into Phyrexian life payments for explosive turns.' }, { name: "Bolas's Citadel", label: 'Makes it hum', reason: 'Lets Ob Nixilis cast spells straight off the top of the library with life.' } ] },
    'borg-cube-22489-cards-zero-dollar-commander': { heading: 'Core Collective Engines & Aristocrat Anchors', description: 'Key artifacts, untap engines, and drain finishers mined from 22,489 owned cards.', cards: [{ name: 'Portal to Phyrexia', label: 'Collective assimilation', reason: 'Forces each opponent to sacrifice three creatures on entry and reanimates threats from any graveyard every upkeep.' }, { name: 'Unwinding Clock', label: 'Four-turn untap engine', reason: "Untaps all your artifacts during every opponent's untap step to multiply mana rocks, draw engines, and tap activations." }, { name: 'Clock of Omens', label: 'Artifact untap loop', reason: 'Taps two untapped artifacts—including tokens or mana rocks—to untap key engines like The One Ring or Portal lines.' }, { name: 'The One Ring', label: 'Protection & card velocity', reason: 'Buys a full turn cycle of protection and turns every Unwinding Clock or Clock of Omens untap into exponential card draw.' }, { name: 'Marionette Master', label: 'Artifact drain finisher', reason: 'Converts every sacrificed Treasure, Clue, or artifact creature into direct life loss scaled by its Fabricate power.' }, { name: 'Teysa Karlov', label: 'Death-trigger doubler', reason: 'Doubles Marionette Master, Tombstone Stairwell, and aristocrat death triggers to close out the table twice as fast.' }, { name: 'Tombstone Stairwell', label: 'Upkeep token storm', reason: 'Floods every upkeep with haste Tombspawn that die at end of turn, feeding massive aristocrat and Teysa drain loops.' }, { name: "Teferi's Protection", label: 'Phase-out insurance', reason: 'Shields your life total and board state through asymmetrical wipes or lethal crackbacks while preserving your setup.' }] },
  'commanders-100-percent-worth-building-around': {
    heading: 'Commanders from the Commander’s Quarters feature',
    description: 'Representative current printings for the seven build-around chapters. Images identify the cards; they are not ownership or edition claims.',
    cards: [
      { name: 'Sakiko, Mother of Summer', label: 'Combat-to-mana engine', reason: 'Turns successful combat into a mana reserve for the next main phase.' },
      { name: 'Meria, Scholar of Antiquity', label: 'Artifact resource engine', reason: 'Makes ordinary artifacts useful as either mana or cards.' },
      { name: 'Alaundo the Seer', label: 'Time-counter engine', reason: 'Builds delayed card advantage around creatures and time counters.' },
      { name: 'Valduk, Keeper of the Flame', label: 'Temporary-equipment pressure', reason: 'Converts equipped creatures into a burst of attacking Elementals.' },
      { name: 'Memnarch', label: 'Artifact control project', reason: 'Uses blue mana and artifacts to take over a long game.' },
      { name: 'Denry Klin, Editor in Chief', label: 'Counter distribution', reason: 'Turns counters into a board-development engine instead of a single threat.' },
      { name: 'Nikya of the Old Ways', label: 'Creature-only constraint', reason: 'Trades noncreature flexibility for explosive creature-based mana.' },
    ],
  },
  'simple-builds-that-dominate-your-playgroup': {
    heading: 'Commanders from the simple-build showcase',
    description: 'The feature’s eight commanders, shown as a quick visual index before the strategy chapters.',
    cards: [
      { name: 'Jasmine Boreal of the Seven', label: 'Vanilla evasion', reason: 'Makes ability-free creatures into a focused evasive threat package.' },
      { name: 'Yargle and Multani', label: 'Commander damage', reason: 'Treats a 18-power commander as a problem to protect and connect.' },
      { name: 'Arcades, the Strategist', label: 'Defender tempo', reason: 'Turns high-toughness defenders into cards and attacking bodies.' },
      { name: 'Edric, Spymaster of Trest', label: 'Evasive card draw', reason: 'Rewards small creatures that can reliably hit an opponent.' },
      { name: 'Ovika, Enigma Goliath', label: 'Spells-to-Goblins', reason: 'Converts noncreature spells into a hasty token army.' },
      { name: 'Omnath, Locus of Mana', label: 'Mana-bank Voltron', reason: 'Stores green mana and turns it into a growing threat.' },
      { name: 'Mr. Orfeo, the Boulder', label: 'Power doubling', reason: 'Doubles a creature’s power and turns the combat step into damage.' },
      { name: 'Ruric Thar, the Unbowed', label: 'Spell punishment', reason: 'Makes noncreature spells painful for opponents to cast.' },
    ],
  },
  'eight-simple-commander-deck-blueprints': {
    heading: 'Visual index of the eight blueprints',
    description: 'Each card anchors one budget-aware shell in the companion build guide.',
    cards: [
      { name: 'Jasmine Boreal of the Seven', label: 'Vanilla evasion midrange', reason: 'Efficient creatures, protection, and ability-free payoffs.' },
      { name: 'Yargle and Multani', label: 'Commander-damage Voltron', reason: 'Pump, evasion, and protection built around one huge body.' },
      { name: 'Arcades, the Strategist', label: 'Defender tempo', reason: 'Defenders become mana, cards, and attackers.' },
      { name: 'Edric, Spymaster of Trest', label: 'Evasive tempo', reason: 'Small evasive creatures become the deck’s draw engine.' },
      { name: 'Ovika, Enigma Goliath', label: 'Hasty Phyrexians', reason: 'Noncreature spells create pressure without giving up interaction.' },
      { name: 'Omnath, Locus of Mana', label: 'Mana-bank Voltron', reason: 'Land ramp feeds a protected, oversized commander.' },
      { name: 'Mr. Orfeo, the Boulder', label: 'Fling and combat damage', reason: 'Power doubling supports both attacks and sacrifice finishes.' },
      { name: 'Ruric Thar, the Unbowed', label: 'Creature-heavy punishment', reason: 'The deck minimizes its own noncreature exposure.' },
    ],
  },
  'brawlternative-shelf-roundup': {
    heading: 'The three finished Brawlternative proposals',
    description: 'Representative commanders for the three fully revised shelf entries.',
    cards: [
      { name: 'The Wise Mothman', label: 'Counters and radiation', reason: 'A graveyard and counter plan with a clear first test.' },
      { name: 'Rakdos, Lord of Riots', label: 'Life-loss sequencing', reason: 'A theatrical creature plan that depends on getting the order right.' },
      { name: 'Karlov of the Ghost Council', label: 'Life-gain pressure', reason: 'Small life-gain events become a large commander and a resilient board.' },
    ],
  },
  'invisible-woman-build-the-wall': {
    heading: 'Cards that change the deck’s posture',
    description: 'Representative current printings from Scryfall for the Invisible Woman Wall conversion.',
    cards: [
      { name: 'Invisible Woman', label: 'Commander engine', reason: 'Cast a noncreature spell before combat, then turn the resulting Wall into a real board plan.' },
      { name: 'Shark Typhoon', label: 'Spell-to-token engine', reason: 'Cycles as a cheap trigger or turns later noncreature spells into evasive threats.' },
      { name: 'Third Path Iconoclast', label: 'Budget token maker', reason: 'Makes the interaction and cantrips already in the deck produce additional bodies.' },
      { name: 'High Alert', label: 'Wall conversion', reason: 'Turns the deck’s high-toughness defensive board into a legitimate attacking force.' },
      { name: 'Impact Tremors', label: 'Noncombat finisher', reason: 'Lets repeated token production close games without exposing every creature to combat.' },
      { name: 'Parallel Lives', label: 'Token multiplier', reason: 'Doubles Walls, Sharks, Monks, and other tokens after the engine is online.' },
      { name: 'Cryptolith Rite', label: 'Token-to-mana bridge', reason: 'Turns a wide board into the colored mana needed for a large spell or activation turn.' },
      { name: 'Aetherflux Reservoir', label: 'High-power alternate win', reason: 'Converts a protected chain of cheap noncreature spells into a noncombat table finish.' },
    ],
  },
  'remote-play-shuffle-tests': {
    heading: 'The Wise Mothman · visual deck desk',
    description: 'A representative commander image and current Scryfall USD reference for the remote-play guide’s featured deck.',
    cards: [{ name: 'The Wise Mothman', label: 'Counters and radiation', reason: 'A visual anchor for the counter, mill, and radiation test described in the remote-play guide.' }],
  },
  'battle-box-october-17-recap': {
    heading: 'Battle Box · featured deck desk',
    description: 'A representative card image and current Scryfall USD reference for the Battle Box recap’s first featured deck.',
    cards: [{ name: 'Goblin Rabblemaster', label: 'Fast pressure', reason: 'A representative threat for the Goblin Cavalcade matchup and its short combat clock.' }],
  },
  'star-trek-adventure-deck-building-2026-11-10': {
    heading: 'Star Trek adventure deck cards',
    description: 'Representative current printings for the four mission lanes. Use the campaign and radar links to inspect the complete build surfaces.',
    cards: [
      { name: 'The Borg Queen', label: 'Assimilation anchor', reason: 'The commander route that makes artifact creatures and opposing graveyards the central question.' },
      { name: "Jhoira's Familiar", label: 'Historic cost reduction', reason: 'A Federation Fleet bridge for making historic permanents and Spacecraft easier to deploy.' },
      { name: 'Tatyova, Benthic Druid', label: 'Landfall draw', reason: 'A Landing Party payoff that turns the land plan into cards.' },
      { name: 'General Chang, Cold Warrior', label: 'Combat support', reason: 'A Klingon Fury direction that keeps attacks and temporary attackers meaningful.' },
      { name: 'Mindcrank', label: 'Graveyard bridge', reason: 'A low-cost Borg experiment that can fill opposing graveyards through incidental life loss.' },
      { name: 'Mesmeric Orb', label: 'High-risk mill', reason: 'A stronger but more expensive universal mill test to wait on until supply settles.' },
    ],
  },
  'deckbox-decks-visual-archive-2026-11-10': {
    heading: 'Deckbox archive card frames',
    description: 'Representative cards from the six saved public lists. Images identify the cards; they do not certify the original printing or legality.',
    cards: [
      { name: 'Delraich', label: 'Sacrifice payoff', reason: 'The anchor for the black graveyard and expendable-creature list.' },
      { name: 'Dark Ritual', label: 'Early acceleration', reason: 'A visible part of the Delraich source list’s fast-start identity.' },
      { name: 'The Rack', label: 'Discard clock', reason: 'Turns the Shadow Rack list’s hand pressure into repeatable damage.' },
      { name: "Emrakul's Hatcher", label: 'Spawn engine', reason: 'The Eldrazi half-list’s bridge from early development to larger threats.' },
      { name: 'Giant Growth', label: 'Combat pump', reason: 'A simple green-aggro signal that makes the saved list’s combat math legible.' },
      { name: 'Clot Sliver', label: 'Team protection', reason: 'The modified Slivers list’s explicit defensive role.' },
    ],
  },
  'precon-upgrade-market-radar-2026-11-10': {
    heading: 'Precon upgrade signal cards',
    description: 'The Gemini brief’s anchors, bridges, and direct upgrade candidates, shown as framed card references before the decision notes.',
    cards: [
      { name: 'The Borg Queen', label: 'Star Trek anchor', reason: 'The release-week commander behind the wait-for-supply posture.' },
      { name: 'Mindcrank', label: 'Borg bridge', reason: 'A low-cost graveyard-filling experiment with a documented tradeoff.' },
      { name: 'Dihada, Binder of Wills', label: 'Mardu commander', reason: "The Legends' Legacy engine for filling the graveyard and supporting legendary permanents." },
      { name: "Primevals' Glorious Rebirth", label: 'Play-first upgrade', reason: 'The direct add that converts a stocked legendary graveyard into a large recovery turn.' },
      { name: 'Doctor Doom, King of Latveria', label: 'Marvel anchor', reason: 'The artifact-and-villain control commander in the supplied clinic.' },
      { name: 'Lightning Greaves', label: 'Protection upgrade', reason: 'A useful zero-equip swap whose observed price kept it outside the current buy posture.' },
    ],
  },
  'precon-swerve-roberts-plague-of-locusts': {
    heading: 'The Locust’s Locusts · swarm package',
    description: 'Representative cards from Robert’s The Locust God build. Use the decklist link in the article to inspect the complete saved source record.',
    cards: [
      { name: 'The Locust God', label: 'Commander engine', reason: 'Turns every card drawn into a hasty flying Insect.' },
      { name: 'Windfall', label: 'Wheel trigger', reason: 'Refills hands while converting the table-wide draw into a new swarm.' },
      { name: 'Skullclamp', label: 'Hive mind draw', reason: 'Sacrifices an individual Insect to create more cards and more bodies.' },
      { name: 'Impact Tremors', label: 'Token-entry finisher', reason: 'Lets the swarm damage opponents without needing every Insect to connect.' },
      { name: 'Throne of the God-Pharaoh', label: 'End-step drain', reason: 'Turns a tapped-out swarm into inevitable life loss.' },
    ],
  },
  'precon-swerve-breya-scrap-to-lethal': {
    heading: 'Breya · Scrap to Lethal package',
    description: 'Representative cards from the artifact-combo pipeline. The source deck remains a separate 60-card WIP; these are the proposed role anchors, not an automatic legality claim.',
    cards: [
      { name: 'Breya, Etherium Shaper', label: 'Artifact commander idea', reason: 'Creates the disposable thopters that make the sacrifice loop possible.' },
      { name: "Ashnod's Altar", label: 'Mana altar', reason: 'Converts thopters and artifacts into the colorless mana that fuels recursion.' },
      { name: 'Krark-Clan Ironworks', label: 'Artifact altar', reason: 'Adds a second sacrifice-to-mana engine for the lethal pipeline.' },
      { name: 'Nim Deathmantle', label: 'Recursion engine', reason: 'Pairs with Breya and an altar to repeat the enter-the-battlefield loop.' },
      { name: 'Fabricate', label: 'Budget tutor', reason: 'Finds an artifact engine without assuming every list needs premium tutors.' },
    ],
  },
  'star-trek-spoiler-season-movers-2026-11-11': {
    heading: 'Star Trek spoiler-season watch cards',
    description: 'Portable Universes Beyond evidence beside the four Star Trek deck roles. Star Trek synergy remains developing until release-week supply is visible.',
    cards: [
      { name: 'Unexpected Windfall', label: 'Portable UB staple', reason: 'A Fallout artifact-and-Treasure card with sustained movement in the supplied brief; verify the exact printing before acting.' },
      { name: 'Leonardo da Vinci', label: 'Supply compression case', reason: 'A reminder that sealed-product opening can overwhelm narrow Commander demand.' },
      { name: "Jhoira's Familiar", label: 'Federation Fleet bridge', reason: 'Historic cost reduction is the clearest existing artifact-role test for the Star Trek clinics.' },
      { name: 'Tatyova, Benthic Druid', label: 'Landing Party bridge', reason: 'Landfall draw gives the deck a durable baseline before speculative energy additions.' },
      { name: 'General Chang, Cold Warrior', label: 'Klingon Fury bridge', reason: 'Combat support keeps artifact additions subordinate to the deck\'s attack plan.' },
      { name: 'Borg Cube', label: 'Borg route test', reason: 'Artifact-creature support belongs after choosing The Borg Queen, Locutus, or charge counters.' },
    ],
  },
  'precon-upgrade-radar-2026-11-11': {
    heading: "Today's precon upgrade anchors",
    description: "Three decision lanes in one visual desk: buy the small Estrid package for play, wait on Giada, and watch Borg supply before committing to a route.",
    cards: [
      { name: 'Estrid, the Masked', label: 'Adaptive Enchantment anchor', reason: 'Untaps enchanted permanents and rewards a resilient enchantress draw package.' },
      { name: "Sythis, Harvest's Hand", label: 'Buy-for-play upgrade', reason: 'Replaces symmetrical draw with enchantment-cast triggers and lifegain; supplied observation $2.41.' },
      { name: 'Jukai Naturalist', label: 'Penny upgrade', reason: "Makes Auras cheaper and stays inside Estrid's existing enchantment identity; supplied observation $0.67." },
      { name: "Enchantress's Presence", label: 'Draw bridge', reason: 'The durable card-flow layer that keeps the deck functioning after an enchantress is removed.' },
      { name: 'Giada, Font of Hope', label: 'Calling All Angels anchor', reason: 'Accelerates Angels and adds counters, but the Foundations release still needs a supply check.' },
      { name: 'Flawless Maneuver', label: 'Wait-for-release protection', reason: 'A logical Giada protection test at the supplied $8.99 observation, with the stock-list cut still unverified.' },
      { name: 'The Borg Queen', label: 'We Are the Borg anchor', reason: 'The assimilation route is the first commander choice to test before buying into Borg, Locutus, or charge-counter packages.' },
      { name: 'Collation Trimatrix', label: 'Borg token card advantage', reason: 'The proposed add over Korok, Liberated Rage converts surplus 1/1 Borg tokens into cards; exact price remains unverified.' },
      { name: 'Skullclamp', label: 'Locutus token bridge', reason: 'A reprint-aware draw engine for the token route; wait for release-week supply rather than chasing a preorder.' },
      { name: 'Academy Ruins', label: 'Artifact recursion watch', reason: 'A portable artifact role worth checking after the list is released, not a confirmed buy today.' },
    ],
  },
  'fallout-wasteland-battle-box-precon-swerve-2026-11-12': {
    heading: 'Fallout Wasteland Battle Box · visual anchors',
    description: 'The proposed 60-card ecosystem keeps the source Commander decks, Battle Box concepts, and collection layers separate.',
    cards: [
      { name: 'The Master, Transcendent', label: 'Rad-Aggro engine', reason: 'The proposed Mutant Menace route’s repeatable mill and reanimation anchor.' },
      { name: 'Liberty Prime, Recharged', label: 'Brotherhood Control finisher', reason: 'The Science! route’s singular end-game threat after the energy package is compressed.' },
      { name: 'The Wise Mothman', label: 'Fallout comparison point', reason: 'A separate radiation and counter identity used to compare the box’s narrative lanes.' },
      { name: 'Nuclear Fallout', label: 'Defining reset', reason: 'A thematic board event to test in the closed economy rather than a generic Commander staple.' },
      { name: 'Radstorm', label: 'Radiation/proliferate event', reason: 'A radioactive spell that gives the box its own resource language.' },
      { name: 'Feral Ghoul', label: 'Flavor-first inclusion', reason: 'A low-power thematic card only needs to compete with the other Fallout decks in the box.' },
      { name: 'Screeching Scorchbeast', label: 'Wasteland threat', reason: 'A story-forward card whose value is judged by the matchup, not a broad Commander ranking.' },
    ],
  },
  'star-trek-mtg-zero-cut-battle-box-commander-guide': {
    heading: 'Core Mana & Flagship Anchors',
    description: 'Key lands and multi-phase anchors powering the 40 → 60 → 100 Star Trek Zero-Cut system.',
    cards: [
      { name: 'Command Tower', label: 'Flagship command mana', reason: 'Universal five-color Commander anchor that bridges Picard and every multi-phase Starfleet list.' },
      { name: 'Azorius Chancery', label: 'Starfleet Command bounce land', reason: 'Generates two mana in a single land drop to fuel Starfleet Command tempo and card advantage.' },
      { name: 'Simic Growth Chamber', label: 'Science & Temporal anchor', reason: 'Ramps Simic Science and Temporal lists while smoothing early-to-midgame curve transitions.' },
      { name: 'Golgari Rot Farm', label: 'Borg / Section 31 engine', reason: 'Supports Golgari graveyard recursion and resource-efficiency lines across 40, 60, and 100 cards.' },
      { name: 'Blood Crypt', label: 'Klingon Vanguard shock land', reason: 'Enables aggressive Rakdos curve-outs on turn one for Klingon Vanguard combat pressure.' },
      { name: 'Sacred Foundry', label: 'Strange New Worlds shock land', reason: 'Provides untapped Boros mana for Strange New Worlds equipment and combat-phase pivots.' },
    ],
  },
};

type SpotlightCard = { name: string; label: string; reason: string; imageUrl?: string; scryfallUri?: string; usd?: string | null; usdFoil?: string | null };

export function CardSpotlightGallery({ slug, article }: { slug: string; article?: ReadingArticle }) {
  const [cards, setCards] = useState<SpotlightCard[]>([]);
  const curatedSpotlight = editorialSpotlights[slug]; const fallbackNames = article?.decklists?.[0]?.makesItHumCards; const fallbackKey = fallbackNames?.join('|') ?? ''; const spotlightSet = curatedSpotlight ?? (fallbackNames?.length ? { heading: 'Key Decklist Cards', description: 'Standout cards that make this build hum.', cards: fallbackNames.map(name => ({ name, label: 'Makes it hum', reason: '' })) } : undefined);
  useEffect(() => {
    if (!spotlightSet) return;
    const localCards = spotlightSet.cards.map(spotlight => ({ ...spotlight, imageUrl: cardReference(spotlight.name)?.imageUrl ?? undefined }));
    setCards(localCards);
    let cancelled = false;
    const load = async () => {
      const results = await Promise.all(spotlightSet.cards.map(async (spotlight) => {
        try {
          const response = await fetch(`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(spotlight.name)}`);
          if (!response.ok) return { ...spotlight, imageUrl: cardReference(spotlight.name)?.imageUrl ?? undefined };
          const card = await response.json() as { image_uris?: { normal?: string }; scryfall_uri?: string; prices?: { usd?: string | null; usd_foil?: string | null } };
          return { ...spotlight, imageUrl: card.image_uris?.normal, scryfallUri: card.scryfall_uri, usd: card.prices?.usd, usdFoil: card.prices?.usd_foil };
        } catch {
          return { ...spotlight, imageUrl: cardReference(spotlight.name)?.imageUrl ?? undefined };
        }
      }));
      if (!cancelled) setCards(results);
    };
    void load();
    return () => { cancelled = true; };
  }, [slug, curatedSpotlight, fallbackKey]);
  if (!spotlightSet || !cards.length) return null;
  return <section className="journal-card-gallery" aria-label={`${spotlightSet.heading} card imagery`}>
    <div className="journal-card-gallery-heading"><div><p className="journal-eyebrow">Card desk · featurettes</p><h2>{spotlightSet.heading}</h2></div><p>{spotlightSet.description}</p></div>
    <div className="journal-card-gallery-grid">{cards.map(card => <article key={card.name} className="journal-card-spotlight">
      <div className="journal-card-spotlight-image">{card.imageUrl ? <img src={card.imageUrl} alt={`${card.name} card art`} loading="lazy" /> : <span>{card.name}</span>}</div>
      <div className="journal-card-spotlight-copy"><p className="journal-eyebrow">{card.label}</p><h3>{card.name}</h3><p>{card.reason}</p><div className="journal-price-widget" aria-label={`Current price reference for ${card.name}`}><span>Current Scryfall USD</span><strong>{card.usd ? `$${card.usd}` : 'Unavailable'}</strong>{card.usdFoil && <small>Foil ${card.usdFoil}</small>}<em>Reference only · not a quote or ownership record</em></div>{card.scryfallUri && <a href={card.scryfallUri} target="_blank" rel="noopener noreferrer">Verify printing and prices on Scryfall →</a>}</div>
    </article>)}</div>
  </section>;
}

export function ReadingOverview({ article }: { article: ReadingArticle }) {
  const feature = readingFeature(article.slug);
  const sections = articleSections(article.body);
  const Icon = feature?.icon ?? BookOpen;
  const externalTarget = feature?.target.startsWith('https://');
  return <aside className="journal-overview" aria-label="Article overview">
    {feature && <div className="journal-takeaways"><p className="journal-eyebrow"><Icon size={18} aria-hidden="true" /> The short version</p><ul>{feature.takeaways.map(item => <li key={item}><Check size={16} aria-hidden="true" /><span>{item}</span></li>)}</ul>
      {externalTarget ? <a href={feature.target} target="_blank" rel="noopener noreferrer" className="journal-primary-link">{feature.action}<ArrowRight size={17} aria-hidden="true" /></a> : <Link href={feature.target} className="journal-primary-link">{feature.action}<ArrowRight size={17} aria-hidden="true" /></Link>}
    </div>}
    <nav aria-label="On this page" className="journal-toc"><p className="journal-eyebrow"><List size={18} aria-hidden="true" /> In this article</p><ol>{sections.map((section, index) => <li key={section.id}><a href={`#${section.id}`}><span>{String(index + 1).padStart(2, '0')}</span>{section.title}</a></li>)}</ol>{feature?.target === '#deck-library' && <a className="journal-toc-library" href="#deck-library">Jump to the deck cards <ArrowRight size={14} aria-hidden="true" /></a>}</nav>
  </aside>;
}

const spotlights = [
  { heading: 'Mothman:', name: 'The Wise Mothman', href: '/brawl-box/the-wise-mothman', text: 'See the counter plan, compare the source list, and export the editorial revision.' },
  { heading: 'Rakdos:', name: 'Rakdos, Lord of Riots', href: '/brawl-box/rakdos-lord-of-riots', text: 'Review the life-loss setup and creature sequencing alongside the full list.' },
  { heading: 'Karlov:', name: 'Karlov of the Ghost Council', href: '/brawl-box/karlov-of-the-ghost-council', text: 'Explore the life-gain packages and the distinct roles of both Daxos cards.' },
];
function InlineDeck({ name, href, text }: typeof spotlights[number]) {
  const reference = cardReference(name);
  const image = reference?.imageUrl;
  return <aside className="journal-inline-deck" aria-label={`${name} deck tools`}>
    {image && <Link href={href} tabIndex={-1} aria-hidden="true"><img src={image} alt="" width="488" height="680" loading="lazy" /></Link>}
    <div><p className="journal-eyebrow">Put the idea into play</p><p className="journal-inline-title"><Link href={href}>{name}</Link></p><p>{text}</p>{reference?.oracleText && <p className="journal-inline-oracle"><strong>Printed Oracle text</strong><br />{reference.oracleText}</p>}<div className="journal-inline-actions"><Link className="journal-primary-link" href={`${href}#buy-online`}><ShoppingBag size={16} aria-hidden="true" /> Buy Online</Link><Link className="journal-text-link" href={href}>Deck & export tools <ArrowRight size={14} aria-hidden="true" /></Link></div></div>
  </aside>;
}
function CommanderHighlightModule({ article }: { article: ReadingArticle }) { const fromDecklists = (article.decklists ?? []).map((deck) => { const match = deck.text.match(/\/\/\s*COMMANDER\s*\r?\n\s*1\s+([^\r\n]+)/i); return match ? { name: match[1].trim(), deckLabel: deck.label } : null; }).filter((item): item is { name: string; deckLabel: string } => item !== null); const commanders = fromDecklists.length > 0 ? fromDecklists : (article.commander?.split(/\s+vs\.?\s+/i) ?? []).map((name) => name.trim()).filter(Boolean).map((name) => ({ name, deckLabel: article.title })); if (commanders.length === 0) return null; return (<section aria-label="Commander Highlight Module" className="my-6 border-2 border-primary/40 bg-primary/5 p-4 sm:p-5"><p className="journal-eyebrow">COMMANDER · DECK HELM</p><h2 className="mt-1 font-serif text-xl font-bold tracking-tight">{commanders.length >= 2 ? 'Showdown Commanders' : 'Featured Commander'}</h2><div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">{commanders.map((cmd) => (<div key={cmd.name} className="flex items-start gap-4 border border-border/60 bg-background/80 p-3"><Link href={`/card/${encodeURIComponent(cmd.name)}`} className="shrink-0"><img src={`https://api.scryfall.${'com'}/cards/named?exact=${encodeURIComponent(cmd.name)}&format=image&version=normal`} alt={cmd.name} width={120} height={168} loading="lazy" className="w-24 sm:w-28 rounded border border-border/50" /></Link><div className="min-w-0 flex flex-col justify-between gap-2"><div><h3 className="font-serif text-base font-bold leading-snug">{cmd.name}</h3><p className="text-xs text-muted-foreground mt-1">{cmd.deckLabel}</p></div><Link href={`/card/${encodeURIComponent(cmd.name)}`} className="journal-text-link text-sm font-medium">View Card &amp; Pricing →</Link></div></div>))}</div></section>); }
function autoLinkLegacyCardMentions(markdown: string): string {
  return markdown.replace(/(\[[^\]]*\]\([^)]*\)|`[^`]*`)|(\*\*([^*\n]{2,40}?)\*\*)/g, (match, protectedSpan: string | undefined, _bold: string | undefined, inner: string | undefined) => { if (protectedSpan || !inner) return match; const name = inner.trim(); if (name.length < 2 || name.length > 40 || name.endsWith(':') || /^https?:\/\//i.test(name)) return match; return `[**${inner}**](/card/${encodeURIComponent(name)})`; }); }
function ReadingProgressAndFloatingBar() { const [progress, setProgress] = useState(0); const [showFloating, setShowFloating] = useState(false); const [copied, setCopied] = useState(false); useEffect(() => { const onScroll = () => { const scrollTop = window.scrollY; const docHeight = document.documentElement.scrollHeight - window.innerHeight; const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0; setProgress(pct); setShowFloating(scrollTop > 320); }; onScroll(); window.addEventListener('scroll', onScroll, { passive: true }); return () => window.removeEventListener('scroll', onScroll); }, []); return (<><div aria-hidden="true" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '3px', zIndex: 60, pointerEvents: 'none' }}><div style={{ width: `${progress}%`, height: '100%' }} className="bg-primary transition-[width] duration-75 ease-out" /></div>{showFloating && (<div className="fixed bottom-5 right-5 z-50 flex items-center gap-1.5 rounded-full border border-border bg-background/95 px-3 py-1.5 shadow-lg backdrop-blur-sm text-xs font-medium" role="region" aria-label="Reading quick actions"><button type="button" onClick={() => { void navigator.clipboard?.writeText(window.location.href); setCopied(true); window.setTimeout(() => setCopied(false), 2000); }} className="rounded-full px-2.5 py-1 hover:bg-muted transition-colors">{copied ? 'Copied!' : 'Copy Link'}</button><span className="h-3.5 w-px bg-border" aria-hidden="true" /><button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="rounded-full px-2.5 py-1 hover:bg-muted transition-colors">Top ↑</button></div>)}</>); }

function CardHoverLink({ href, children }: { href: string; children: React.ReactNode }) { const [hovered, setHovered] = useState(false); const rawName = href.slice('/card/'.length).split('#')[0].split('?')[0]; let cardName = rawName; try { cardName = decodeURIComponent(rawName); } catch { cardName = rawName; } const imageUrl = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(cardName)}&format=image&version=normal`; return (<span className="relative inline-block" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocus={() => setHovered(true)} onBlur={() => setHovered(false)}><Link href={href} className="underline decoration-primary/40 underline-offset-4 hover:decoration-primary transition-colors">{children}</Link>{hovered && cardName ? (<span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-52 -translate-x-1/2 rounded-lg border border-border bg-popover p-1.5 shadow-xl" role="tooltip"><img src={imageUrl} alt={cardName} width={208} height={290} className="h-auto w-full rounded" /></span>) : null}</span>); } function BoosterBoxMemoryCard({ article }: { article: ReadingArticle }) { const box = PERIOD_BATTLE_BOXES.find((b) => b.blogSlug === article.slug); if (!box) return null; const standoutCards = Array.from(new Set(box.decks.flatMap((d) => d.cards.filter((c) => c.role === 'spell').slice(0, 2).map((c) => c.name)))).slice(0, 6); return (<aside aria-label="Booster Box Memory" className="my-6 border-2 border-primary/40 bg-primary/5 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><p className="journal-eyebrow">Booster Box Memory</p><span className="border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">{box.drawerId}</span></div><p className="mt-2 text-sm leading-6 text-foreground">{box.boosterMemory}</p>{standoutCards.length > 0 && (<div className="mt-3 flex flex-wrap gap-1.5">{standoutCards.map((name) => (<Link key={name} href={`/card/${encodeURIComponent(name)}`} className="rounded border border-border bg-background/80 px-2.5 py-1 font-mono text-xs font-medium text-primary hover:border-primary transition-colors">{name}</Link>))}</div>)}<div className="mt-4"><Link href="/battle-box" className="journal-text-link text-sm font-bold">Open 60-Card Battle Box &amp; Pull Sheets →</Link></div></aside>); } export function ReadingBody({ article }: { article: ReadingArticle }) { const [plainReading, setPlainReading] = useState<boolean>(() => { try { return window.localStorage.getItem('mtgtracker-plain-reading') === 'true'; } catch { return false; } }); const togglePlainReading = (next: boolean) => { setPlainReading(next); try { window.localStorage.setItem('mtgtracker-plain-reading', String(next)); } catch {} }; const readingBar = (<div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3 text-xs" role="group" aria-label="Reading typography mode"><span className="font-mono uppercase tracking-wider text-muted-foreground">Reading Mode</span><div className="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5"><button type="button" onClick={() => togglePlainReading(false)} aria-pressed={!plainReading} className={`rounded px-2.5 py-1 font-medium transition-colors ${!plainReading ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Zine</button><button type="button" onClick={() => togglePlainReading(true)} aria-pressed={plainReading} className={`rounded px-2.5 py-1 font-medium transition-colors ${plainReading ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Plain Sans</button></div></div>);
  const body = article.body.replace(/^---\n[\s\S]*?\n---\n*/, '').replace(/^```yaml\n---\n[\s\S]*?\n---\n```\n*/, '').replace(/^# [^\n]*\n+/, '').replace(/```mtg-card\n[\s\S]*?```\n*/g, '');
  if (article.slug.startsWith('market-watch-')) {
    const sourceDate = article.slug.slice('market-watch-'.length);
    return <article className={`journal-prose ${plainReading ? 'font-sans leading-[1.75] [&_*]:font-sans' : ''}`} style={plainReading ? { fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', lineHeight: 1.75 } : undefined} aria-label="Article text">{readingBar}<ReadingProgressAndFloatingBar /><MarketPostMarkdown body={marketJournalWithEmbeds(body, sourceDate)} sourceDate={sourceDate} /></article>;
  }
  const sections = body.split(/(?=^## )/m);
  return <article className={`journal-prose ${plainReading ? 'font-sans leading-[1.75] [&_*]:font-sans' : ''}`} style={plainReading ? { fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', lineHeight: 1.75 } : undefined} aria-label="Article text">{readingBar}<ReadingProgressAndFloatingBar />{article.series === "Commander Precon Swerve" ? <PreconSwerveSeriesNav currentPart={article.part} /> : null}<CommanderHighlightModule article={article} /><BoosterBoxMemoryCard article={article} />{sections.map((section, index) => {
    const title = section.match(/^## (.+)/)?.[1];
    return <section className={title ? 'journal-section' : 'journal-intro'} key={index} aria-label={title}>
      {section.split(/(?=^### )/m).map((subsection, subIndex) => <React.Fragment key={subIndex}>
      {subsection.split(/(\[\[referral:(?:cue|trademagic)\]\]\s*)/g).map((part, partIndex) => {
        const referralMatch = part.match(/^\[\[referral:(cue|trademagic)\]\]/);
        if (referralMatch) return <ReferralChip key={`referral-${partIndex}`} id={referralMatch[1] as 'cue' | 'trademagic'} />;
        if (!part.trim()) return null;
        return <ReactMarkdown key={`md-${partIndex}`} remarkPlugins={[remarkGfm]} components={{
          h2: ({ children }) => <h2 id={headingId(title ?? String(children))}><span className="journal-section-number" aria-hidden="true">{String(index).padStart(2, '0')}</span>{children}</h2>,
          h3: ({ children }) => <h3>{children}</h3>,
          a: ({ href, children }) => href?.startsWith('/card/') ? <CardHoverLink href={href}>{children}</CardHoverLink> : href?.startsWith('/') ? <Link href={href}>{children}</Link> : <a href={href} {...(href?.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>,
        }}>{EDITORIAL_BOLD_ARTICLE_SLUGS.has(article.slug) ? part : autoLinkLegacyCardMentions(part)}</ReactMarkdown>;
      })}
      {article.slug === 'brawlternative-shelf-roundup' && subsection.startsWith('### ') && spotlights.filter(item => subsection.split('\n')[0].includes(item.href)).map(item => <InlineDeck key={item.href} {...item} />)}
      </React.Fragment>)}
    </section>;
  })}{article.decklists && article.decklists.length > 0 ? <div id="decklists" className="scroll-mt-24 space-y-6">{article.decklists.map((deck) => <JournalDecklistBlock key={deck.downloadUrl} title={deck.label} downloadUrl={deck.downloadUrl} text={deck.text} makesItHumCards={deck.makesItHumCards} />)}</div> : null}{article.series === "Commander Precon Swerve" ? <PreconSwerveSeriesNav currentPart={article.part} /> : null}</article>;
}

export function ReadingMeta({ body }: { body: string }) {
  return <span className="journal-reading-time"><Clock3 size={15} aria-hidden="true" /> {readingMinutes(body)} min read</span>;
}

const EDITORIAL_BOLD_ARTICLE_SLUGS = new Set([
  'from-manus-to-cue-to-gemini-freebuff-how-decktune-was-built',
  'welcome-to-magic-the-gathering',
  'your-first-mtg-deck-start-with-the-table',
  'simple-mtg-collection-management-for-beginners',
  'mtg-boosters-vs-singles-for-new-players',
  'find-your-mtg-playstyle-and-build-a-friendly-pod',
  'nauctis-casual-tables-preview',
  'why-bigger-graveyards-make-better-games',
  'sea-monster-rules-smooth-table-nights',
]);

const relatedReadingCards: Record<string, string> = {
  'borg-cube-22489-cards-zero-dollar-commander': 'Portal to Phyrexia',
  'remote-play-shuffle-tests': 'The Wise Mothman',
  'brawlternative-shelf-roundup': 'The Wise Mothman',
  'battle-box-october-17-recap': 'Goblin Rabblemaster',
  'commanders-100-percent-worth-building-around': 'Sakiko, Mother of Summer',
  'simple-builds-that-dominate-your-playgroup': 'Jasmine Boreal of the Seven',
  'eight-simple-commander-deck-blueprints': 'Jasmine Boreal of the Seven',
  'invisible-woman-build-the-wall': 'Invisible Woman',
  'typa-restock-alerts-reality-fracture': 'Fractured Identity',
  'star-trek-adventure-deck-building-2026-11-10': 'The Borg Queen',
  'deckbox-decks-visual-archive-2026-11-10': 'Delraich',
  'precon-upgrade-market-radar-2026-11-10': "Primevals' Glorious Rebirth", 'star-trek-mtg-zero-cut-battle-box-commander-guide': 'Captain Jean-Luc Picard',
};

function relatedReadingImage(slug: string) {
  const known = journalCardImage(slug);
  if (known?.imageUrl && !known.imageUrl.includes('/manus-storage/')) {
    if (known.artUrl && !known.artUrl.includes('/manus-storage/')) return known.artUrl;
    return known.imageUrl.replace(/\/normal\//, '/art_crop/').replace(/version=normal/, 'version=art_crop');
  }
  const name = relatedReadingCards[slug] ?? 'Sol Ring';
  return `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}&format=image&version=art_crop`;
}

function selectRelatedArticles(articles: ReadingArticle[], currentSlug: string) {
  const current = articles.find(item => item.slug === currentSlug);
  const candidates = articles.filter(item => item.slug !== currentSlug);
  const bySlug = new Map(candidates.map(item => [item.slug, item]));
  const selected: ReadingArticle[] = [];
  const seen = new Set<string>();
  const add = (item?: ReadingArticle) => {
    if (item && !seen.has(item.slug) && selected.length < 3) {
      selected.push(item);
      seen.add(item.slug);
    }
  };
  if (current?.relatedSlugs?.length) {
    current.relatedSlugs.slice(0, 3).forEach(slug => add(bySlug.get(slug)));
    return selected;
  }
  candidates.filter(item => current?.category && item.category === current.category).forEach(add);
  const currentTags = new Set(current?.tags ?? []);
  candidates.filter(item => item.tags?.some(tag => currentTags.has(tag))).forEach(add);
  candidates.forEach(add);
  return selected;
}

export function RelatedReading({ articles, currentSlug }: { articles: ReadingArticle[]; currentSlug: string }) { const scrollRef = useRef<HTMLDivElement>(null); const items = selectRelatedArticles(articles, currentSlug); return <nav className="journal-related" aria-label="Keep reading"><div className="flex items-end justify-between gap-4" style={{ display: 'flex' }}><div><p className="journal-eyebrow"><BookOpen size={17} aria-hidden="true" /> Keep exploring</p><h2>From the notebook to the table</h2></div><div className="flex items-center gap-2 shrink-0"><button type="button" aria-label="Scroll related reading left" onClick={() => scrollRef.current?.scrollBy({ left: -340, behavior: 'smooth' })} className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-border bg-background hover:bg-muted transition-colors"><ChevronLeft size={18} aria-hidden="true" /></button><button type="button" aria-label="Scroll related reading right" onClick={() => scrollRef.current?.scrollBy({ left: 340, behavior: 'smooth' })} className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-border bg-background hover:bg-muted transition-colors"><ChevronRight size={18} aria-hidden="true" /></button></div></div><div ref={scrollRef} className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory" style={{ display: 'flex' }}>{items.map(item => <Link key={item.slug} href={`/blog/${item.slug}`} className="w-[280px] sm:w-[320px] shrink-0 snap-start"><div className="journal-related-image">{Boolean(relatedReadingImage(item.slug)?.trim()) && <img src={relatedReadingImage(item.slug)} alt="" loading="lazy" />}</div><div className="journal-related-copy"><span>{readingFeature(item.slug)?.label ?? 'Play journal'}</span><h3>{item.title}</h3><p>{item.summary}</p><strong>Read the story <ArrowRight size={16} aria-hidden="true" /></strong></div></Link>)}</div></nav>; }
