import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DECK_GALLERY_PATH = path.join(ROOT, "client/public/data/deck-gallery.json");
const PERIOD_BOXES_PATH = path.join(ROOT, "client/src/data/periodBattleBoxes.ts");
const CARD_REF_PATH = path.join(ROOT, "client/src/data/battleBoxCardReference.json");
const OUT_JSON_PATH = path.join(ROOT, "weekly-battlebox-proposal.json");
const OUT_MD_PATH = path.join(ROOT, "weekly-battlebox-proposal.md");

const VALID_COLORS = ["W", "U", "B", "R", "G"];
const BASIC_LAND_BY_COLOR = {
  W: "Plains",
  U: "Island",
  B: "Swamp",
  R: "Mountain",
  G: "Forest",
};
const BASIC_LAND_SET = new Set([
  "plains",
  "island",
  "swamp",
  "mountain",
  "forest",
  "snow-covered plains",
  "snow-covered island",
  "snow-covered swamp",
  "snow-covered mountain",
  "snow-covered forest",
  "wastes",
]);

const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
];

const GUILD_META = {
  WU: { name: "Azorius", rpgClass: "Sky-Marshal Tactician", flavor: "Tempo fliers, blink value, and crisp permission." },
  UB: { name: "Dimir", rpgClass: "Shadow-Archivist", flavor: "Evasive infiltrators, graveyard recursion, and surgical removal." },
  BR: { name: "Rakdos", rpgClass: "Blood-Forgewright", flavor: "Aggressive creatures, artifact/creature sacrifice, and reach." },
  RG: { name: "Gruul", rpgClass: "Wild-Beastwarden", flavor: "Efficient ramp, trample threats, and combat tricks." },
  GW: { name: "Selesnya", rpgClass: "Grove-Templar", flavor: "Tokens, +1/+1 counters, and resilient midrange bodies." },
  WB: { name: "Orzhov", rpgClass: "Tithe-Inquisitor", flavor: "Lifedrain attrition, recursion, and efficient removal." },
  UR: { name: "Izzet", rpgClass: "Storm-Artificer", flavor: "Spellslinger triggers, card velocity, and burn reach." },
  BG: { name: "Golgari", rpgClass: "Rot-Druid", flavor: "Self-mill, graveyard value, and deathtouch blockers." },
  RW: { name: "Boros", rpgClass: "Sun-Vanguard", flavor: "Go-wide battalions, combat anthems, and direct burn." },
  GU: { name: "Simic", rpgClass: "Bio-Shaper", flavor: "Flash tempo, +1/+1 counter growth, and card draw." },
  W: { name: "Mono-White", rpgClass: "Shield-Paladin", flavor: "Low-curve vigilance threats and combat tricks." },
  U: { name: "Mono-Blue", rpgClass: "Tide-Scholar", flavor: "Evasive fliers, bounce, and card selection." },
  B: { name: "Mono-Black", rpgClass: "Dusk-Warlock", flavor: "Graveyard recursion, drain, and hard removal." },
  R: { name: "Mono-Red", rpgClass: "Ember-Berserker", flavor: "Fast haste pressure and direct damage." },
  G: { name: "Mono-Green", rpgClass: "Thorn-Ranger", flavor: "Mana acceleration and oversized tramplers." },
};

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function parsePeriodBattleBoxes(tsSource) {
  const existingBoxes = [];
  const featuredCards = new Set();
  const existingColorIdentities = new Set();

  const boxBlockRegex = /id:\s*"([^"]+)",\s*title:\s*"([^"]+)"/g;
  let match;
  while ((match = boxBlockRegex.exec(tsSource)) !== null) {
    existingBoxes.push({ id: match[1], title: match[2] });
  }

  const colorIdRegex = /colorIdentity:\s*"([^"]+)"/g;
  while ((match = colorIdRegex.exec(tsSource)) !== null) {
    existingColorIdentities.add(match[1].toUpperCase());
  }

  const cardRegex = /\{\s*name:\s*"([^"]+)",\s*count:\s*(\d+),\s*role:\s*"(spell|land)"\s*\}/g;
  while ((match = cardRegex.exec(tsSource)) !== null) {
    featuredCards.add(match[1].toLowerCase());
  }

  return { existingBoxes, featuredCards, existingColorIdentities };
}

function normalizeColors(rawColors) {
  if (!Array.isArray(rawColors)) return [];
  const filtered = [];
  for (const c of rawColors) {
    const up = String(c || "").toUpperCase();
    if (VALID_COLORS.includes(up) && !filtered.includes(up)) {
      filtered.push(up);
    }
  }
  return filtered.sort((a, b) => VALID_COLORS.indexOf(a) - VALID_COLORS.indexOf(b));
}

function buildSurplusInventory() {
  const gallery = readJson(DECK_GALLERY_PATH);
  const cardRefRaw = readJson(CARD_REF_PATH);
  const periodTs = fs.readFileSync(PERIOD_BOXES_PATH, "utf8");
  const { existingBoxes, featuredCards, existingColorIdentities } = parsePeriodBattleBoxes(periodTs);

  const refByLower = new Map();
  for (const [name, info] of Object.entries(cardRefRaw)) {
    refByLower.set(name.toLowerCase(), { name, ...info });
  }

  const galleryMap = new Map();
  const entries = Array.isArray(gallery?.entries) ? gallery.entries : [];
  for (const entry of entries) {
    const allLines = [
      ...(Array.isArray(entry.main) ? entry.main : []),
      ...(Array.isArray(entry.sideboard) ? entry.sideboard : []),
    ];
    for (const line of allLines) {
      const rawName = String(line?.name ?? "").trim();
      if (!rawName) continue;
      const lower = rawName.toLowerCase();
      if (BASIC_LAND_SET.has(lower)) continue;
      const qty = Math.max(1, Math.floor(Number(line?.quantity ?? 1) || 1));
      const printing = String(line?.printing ?? "").trim().toUpperCase();
      const existing = galleryMap.get(lower);
      if (existing) {
        existing.quantity += qty;
        existing.deckCount += 1;
        if (printing && !existing.sets.includes(printing)) existing.sets.push(printing);
      } else {
        galleryMap.set(lower, {
          name: refByLower.get(lower)?.name ?? rawName,
          quantity: qty,
          deckCount: 1,
          sets: printing ? [printing] : [],
        });
      }
    }
  }

  const surplusCards = [];
  const seenLower = new Set();

  for (const [lower, gCard] of galleryMap.entries()) {
    if (featuredCards.has(lower)) continue;
    seenLower.add(lower);
    const ref = refByLower.get(lower);
    const typeLine = String(ref?.type_line ?? "");
    const role = typeLine.toLowerCase().includes("land") ? "land" : "spell";
    const colors = normalizeColors(ref?.color_identity ?? ref?.colors ?? []);
    const keywords = Array.isArray(ref?.keywords) ? ref.keywords : [];
    const setCode = gCard.sets[0] || String(ref?.set ?? "").toUpperCase();
    surplusCards.push({
      name: gCard.name,
      quantity: Math.min(4, Math.max(2, gCard.quantity)),
      galleryQuantity: gCard.quantity,
      deckCount: gCard.deckCount,
      colors,
      role,
      typeLine,
      keywords,
      setCode,
      source: "deck-gallery",
    });
  }

  for (const [lower, ref] of refByLower.entries()) {
    if (BASIC_LAND_SET.has(lower) || featuredCards.has(lower) || seenLower.has(lower)) continue;
    const typeLine = String(ref?.type_line ?? "");
    const role = typeLine.toLowerCase().includes("land") ? "land" : "spell";
    const colors = normalizeColors(ref?.color_identity ?? ref?.colors ?? []);
    const keywords = Array.isArray(ref?.keywords) ? ref.keywords : [];
    surplusCards.push({
      name: ref.name,
      quantity: 3,
      galleryQuantity: 0,
      deckCount: 0,
      colors,
      role,
      typeLine,
      keywords,
      setCode: String(ref?.set ?? "").toUpperCase(),
      source: "card-reference",
    });
  }

  const pairKeys = ["WU", "UB", "BR", "RG", "GW", "WB", "UR", "BG", "RW", "GU"];
  const clusters = pairKeys.map((key) => {
    const targetColors = key.split("");
    const matching = surplusCards.filter((card) => {
      if (card.colors.length === 0) return true;
      return card.colors.every((c) => targetColors.includes(c));
    });
    const spells = matching.filter((c) => c.role === "spell");
    const lands = matching.filter((c) => c.role === "land");
    const galleryHits = spells.filter((c) => c.source === "deck-gallery").length;
    const noveltyBonus = existingColorIdentities.has(key) ? 0 : 25;
    const score = galleryHits * 3 + Math.min(spells.length, 40) + noveltyBonus;
    return {
      colorIdentity: key,
      colors: targetColors,
      score,
      spellCount: spells.length,
      landCount: lands.length,
      galleryHits,
      spells,
      lands,
    };
  });

  clusters.sort((a, b) => b.score - a.score || a.colorIdentity.localeCompare(b.colorIdentity));

  return {
    existingBoxes,
    featuredCardsCount: featuredCards.size,
    galleryEntriesCount: entries.length,
    totalSurplusCards: surplusCards.length,
    clusters,
  };
}

function normalizeAndValidateDeck(rawDeck, fallbackCluster, index) {
  const colors = normalizeColors(rawDeck?.colors);
  const resolvedColors = colors.length > 0 ? colors : fallbackCluster.colors;
  const colorIdentity = resolvedColors.join("");
  const guild = GUILD_META[colorIdentity] ?? {
    name: colorIdentity || "Colorless",
    rpgClass: "Surplus Tactician",
    flavor: "Under-used surplus synergy core.",
  };

  const merged = new Map();
  let total = 0;

  const rawCards = Array.isArray(rawDeck?.cards) ? rawDeck.cards : [];
  for (const item of rawCards) {
    if (total >= 60) break;
    const name = String(item?.name ?? "").trim();
    if (!name) continue;
    const lower = name.toLowerCase();
    const isBasic = BASIC_LAND_SET.has(lower);
    const maxAllowed = isBasic ? 60 : 4;
    const reqCount = Math.max(1, Math.floor(Number(item?.count ?? item?.quantity ?? 1) || 1));
    const existing = merged.get(lower);
    const already = existing?.count ?? 0;
    const take = Math.min(reqCount, maxAllowed - already, 60 - total);
    if (take <= 0) continue;
    const role = isBasic || item?.role === "land" ? "land" : "spell";
    if (existing) {
      existing.count += take;
    } else {
      merged.set(lower, { name, count: take, role });
    }
    total += take;
  }

  let colorIdx = 0;
  const landColors = resolvedColors.length > 0 ? resolvedColors : ["W"];
  while (total < 60) {
    const c = landColors[colorIdx % landColors.length];
    const basicName = BASIC_LAND_BY_COLOR[c];
    const lower = basicName.toLowerCase();
    const existing = merged.get(lower);
    if (existing) {
      existing.count += 1;
    } else {
      merged.set(lower, { name: basicName, count: 1, role: "land" });
    }
    total += 1;
    colorIdx += 1;
  }

  const cards = Array.from(merged.values());
  const sum = cards.reduce((acc, c) => acc + c.count, 0);
  if (sum !== 60) {
    throw new Error(`Deck ${index + 1} failed 60-card validation (got ${sum})`);
  }

  const slugId = String(rawDeck?.id ?? `${guild.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-surplus-${index + 1}`)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-");

  return {
    id: slugId,
    name: String(rawDeck?.name ?? `${guild.name} — ${guild.rpgClass}`).trim(),
    colors: resolvedColors,
    colorIdentity,
    rpgClass: String(rawDeck?.rpgClass ?? guild.rpgClass).trim(),
    rpgSupercharge: String(rawDeck?.rpgSupercharge ?? guild.flavor).trim(),
    rareSeasoning: String(rawDeck?.rareSeasoning ?? "1-2x rare guild/archetype payoffs from the binder").trim(),
    rivalDecks: Array.isArray(rawDeck?.rivalDecks) && rawDeck.rivalDecks.length > 0
      ? rawDeck.rivalDecks
      : [{ label: "Battle Box Hub", path: "/battle-box" }],
    cards,
  };
}

function buildDeterministicProposal(scan) {
  const chosenClusters = [];
  const usedColors = new Set();
  for (const cluster of scan.clusters) {
    if (chosenClusters.length >= 4) break;
    const overlap = cluster.colors.filter((c) => usedColors.has(c)).length;
    if (chosenClusters.length < 2 || overlap <= 1) {
      chosenClusters.push(cluster);
      cluster.colors.forEach((c) => usedColors.add(c));
    }
  }
  while (chosenClusters.length < 4 && scan.clusters.length > chosenClusters.length) {
    const next = scan.clusters.find((c) => !chosenClusters.includes(c));
    if (!next) break;
    chosenClusters.push(next);
  }

  const decks = chosenClusters.map((cluster, idx) => {
    const guild = GUILD_META[cluster.colorIdentity] ?? {
      name: cluster.colorIdentity,
      rpgClass: "Surplus Vanguard",
      flavor: "Under-used surplus cards united into a cohesive 60-card Battle Box core.",
    };

    const sortedSpells = [...cluster.spells].sort((a, b) => {
      const aCol = a.colors.length > 0 ? 1 : 0;
      const bCol = b.colors.length > 0 ? 1 : 0;
      return bCol - aCol || b.galleryQuantity - a.galleryQuantity || a.name.localeCompare(b.name);
    });

    const cards = [];
    let spellTotal = 0;
    for (const sp of sortedSpells) {
      if (spellTotal >= 36) break;
      const take = Math.min(4, sp.quantity || 3, 36 - spellTotal);
      if (take <= 0) continue;
      cards.push({ name: sp.name, count: take, role: "spell" });
      spellTotal += take;
    }

    let landTotal = 0;
    for (const ln of cluster.lands) {
      if (landTotal >= 8) break;
      const take = Math.min(4, ln.quantity || 2, 8 - landTotal);
      if (take <= 0) continue;
      cards.push({ name: ln.name, count: take, role: "land" });
      landTotal += take;
    }

    const neededBasics = 60 - spellTotal - landTotal;
    const perColor = Math.floor(neededBasics / cluster.colors.length);
    let rem = neededBasics % cluster.colors.length;
    for (const c of cluster.colors) {
      const add = perColor + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
      if (add > 0) {
        cards.push({ name: BASIC_LAND_BY_COLOR[c], count: add, role: "land" });
      }
    }

    return normalizeAndValidateDeck(
      {
        id: `${guild.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-surplus-core`,
        name: `${guild.name} — ${guild.rpgClass}`,
        colors: cluster.colors,
        rpgClass: guild.rpgClass,
        rpgSupercharge: `${guild.flavor} Built from ${cluster.galleryHits} gallery surplus cards not yet featured in a Period Battle Box.`,
        rareSeasoning: `1-2x ${guild.name} rares from the binder`,
        cards,
      },
      cluster,
      idx
    );
  });

  const setCounts = new Map();
  for (const c of chosenClusters) {
    for (const sp of c.spells.slice(0, 20)) {
      if (sp.setCode) setCounts.set(sp.setCode, (setCounts.get(sp.setCode) ?? 0) + 1);
    }
  }
  const topSets = Array.from(setCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([s]) => s);

  const dateTag = new Date().toISOString().slice(0, 10);
  const proposal = {
    id: `surplus-cluster-${dateTag}`,
    title: `Surplus Guilds — Under-Used Archive (${dateTag})`,
    sets: topSets.length > 0 ? topSets : ["SURPLUS"],
    drawerId: `Drawer S-${dateTag.slice(5, 7)} · Weekly Scan`,
    blogSlug: `weekly-battlebox-proposal-${dateTag}`,
    boosterMemory:
      "Pulling overlooked multi-format staples and guild role-players out of the deck gallery surplus that have not yet appeared in any Period Battle Box.",
    rareSeasoning:
      "Season each 60-card core with 1-2x on-color rares from your trade binder.",
    decks,
  };

  return {
    mode: "deterministic-method-a",
    model: null,
    proposal,
    storyMarkdown: renderMarkdownStory(proposal, scan, "deterministic-method-a", null),
  };
}

async function buildGroqProposal(scan, apiKey) {
  const candidateClusters = scan.clusters.slice(0, 4);
  const compactPool = candidateClusters.map((cluster) => ({
    colorIdentity: cluster.colorIdentity,
    galleryHits: cluster.galleryHits,
    spells: cluster.spells.slice(0, 28).map((s) => ({
      name: s.name,
      available: s.quantity,
      type: s.typeLine,
      set: s.setCode || undefined,
    })),
    lands: cluster.lands.slice(0, 6).map((l) => ({
      name: l.name,
      available: l.quantity,
    })),
  }));

  const requestMessages = [
    {
      role: "system",
      content:
        "You are an expert Magic: The Gathering Battle Box designer. Given 4 under-used surplus archetype clusters, design a cohesive 4-deck x 60-card Period Battle Box JSON. Each deck MUST have exactly 60 cards (max 4 copies of any non-basic card, plus Plains/Island/Swamp/Mountain/Forest as needed). Return valid JSON with keys: id, title, sets (array of set codes), drawerId, blogSlug, boosterMemory, rareSeasoning, storyMarkdown (a vivid 2-3 paragraph story), and decks (array of 4 objects with id, name, colors, colorIdentity, rpgClass, rpgSupercharge, rareSeasoning, cards: [{ name, count, role: 'spell'|'land' }]).",
    },
    {
      role: "user",
      content: JSON.stringify({
        existingBoxes: scan.existingBoxes.map((b) => b.title),
        candidateClusters: compactPool,
      }),
    },
  ];

  let response = null;
  let usedModel = GROQ_MODELS[0];
  for (const model of GROQ_MODELS) {
    const candidateResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_completion_tokens: 4096,
        response_format: { type: "json_object" },
        messages: requestMessages,
      }),
    });
    response = candidateResponse;
    usedModel = model;
    if (candidateResponse.status !== 404) {
      break;
    }
  }

  if (!response || !response.ok) {
    throw new Error(`Groq API returned HTTP ${response?.status ?? "unknown"}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("Groq API returned empty content");
  }

  const parsed = JSON.parse(content);
  const rawDecks = Array.isArray(parsed?.decks) ? parsed.decks : [];
  if (rawDecks.length !== 4) {
    throw new Error(`Expected 4 decks from Groq, got ${rawDecks.length}`);
  }

  const decks = rawDecks.map((d, idx) =>
    normalizeAndValidateDeck(d, candidateClusters[idx] ?? candidateClusters[0], idx)
  );

  const dateTag = new Date().toISOString().slice(0, 10);
  const proposal = {
    id: String(parsed?.id ?? `surplus-groq-${dateTag}`),
    title: String(parsed?.title ?? `Weekly Surplus Battle Box (${dateTag})`),
    sets: Array.isArray(parsed?.sets) && parsed.sets.length > 0 ? parsed.sets : ["SURPLUS"],
    drawerId: String(parsed?.drawerId ?? `Drawer G-${dateTag.slice(5, 7)}`),
    blogSlug: String(parsed?.blogSlug ?? `weekly-battlebox-proposal-${dateTag}`),
    boosterMemory: String(parsed?.boosterMemory ?? "Synthesized from under-used surplus clusters."),
    rareSeasoning: String(parsed?.rareSeasoning ?? "1-2x on-color rares from the binder."),
    decks,
  };

  const storyMarkdown = renderMarkdownStory(
    proposal,
    scan,
    "groq",
    usedModel,
    typeof parsed?.storyMarkdown === "string" ? parsed.storyMarkdown : ""
  );

  return {
    mode: "groq",
    model: usedModel,
    proposal,
    storyMarkdown,
  };
}

function renderMarkdownStory(proposal, scan, mode, model, customStory = "") {
  const lines = [
    `# ${proposal.title}`,
    "",
    `- **Generated:** ${new Date().toISOString()}`,
    `- **Mode:** \`${mode}\`${model ? ` (\`${model}\`)` : " ($0 deterministic Method A)"}`,
    `- **Scanned:** ${scan.galleryEntriesCount} deck gallery entries, ${scan.existingBoxes.length} existing Period Battle Boxes (${scan.featuredCardsCount} featured cards excluded)`,
    `- **Surplus Pool:** ${scan.totalSurplusCards} under-used card entries`,
    `- **Sets:** ${proposal.sets.join(", ")}`,
    `- **Drawer:** ${proposal.drawerId}`,
    "",
    "## Booster Memory & Story",
    "",
    customStory ? customStory.trim() : proposal.boosterMemory,
    "",
    `**Rare Seasoning:** ${proposal.rareSeasoning}`,
    "",
    "## Proposed 4-Deck × 60-Card Lineup",
    "",
  ];

  for (const deck of proposal.decks) {
    const total = deck.cards.reduce((s, c) => s + c.count, 0);
    const spells = deck.cards.filter((c) => c.role === "spell").reduce((s, c) => s + c.count, 0);
    const lands = total - spells;
    lines.push(`### ${deck.name} (${deck.colorIdentity} · ${deck.rpgClass})`);
    lines.push(`- **Total Cards:** ${total} (${spells} spells + ${lands} lands)`);
    lines.push(`- **RPG Supercharge:** ${deck.rpgSupercharge}`);
    lines.push(`- **Rare Seasoning:** ${deck.rareSeasoning}`);
    lines.push("");
    lines.push("| Qty | Card | Role |");
    lines.push("|---:|---|---|");
    for (const card of deck.cards) {
      lines.push(`| ${card.count} | ${card.name} | ${card.role} |`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function validateProposal(proposal) {
  if (!proposal || !Array.isArray(proposal.decks) || proposal.decks.length !== 4) {
    throw new Error(`Proposal must contain exactly 4 decks (got ${proposal?.decks?.length ?? 0}).`);
  }
  for (const deck of proposal.decks) {
    const sum = deck.cards.reduce((acc, c) => acc + c.count, 0);
    if (sum !== 60) {
      throw new Error(`Deck "${deck.name}" sums to ${sum} cards instead of 60.`);
    }
  }
}

async function main() {
  const scan = buildSurplusInventory();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  let result;
  if (groqKey) {
    try {
      result = await buildGroqProposal(scan, groqKey);
    } catch (err) {
      console.warn(`[weekly-battlebox-scan] Groq synthesis failed (${err.message}); falling back to deterministic Method A.`);
      result = buildDeterministicProposal(scan);
    }
  } else {
    result = buildDeterministicProposal(scan);
  }

  validateProposal(result.proposal);

  const outputJson = {
    generatedAt: new Date().toISOString(),
    mode: result.mode,
    model: result.model,
    scanStats: {
      galleryEntries: scan.galleryEntriesCount,
      existingPeriodBoxes: scan.existingBoxes.length,
      featuredCardsExcluded: scan.featuredCardsCount,
      surplusCardsFound: scan.totalSurplusCards,
    },
    proposal: result.proposal,
  };

  fs.writeFileSync(OUT_JSON_PATH, `${JSON.stringify(outputJson, null, 2)}\n`, "utf8");
  fs.writeFileSync(OUT_MD_PATH, `${result.storyMarkdown}\n`, "utf8");

  console.log(`[weekly-battlebox-scan] Mode: ${result.mode}`);
  console.log(`[weekly-battlebox-scan] Proposed: ${result.proposal.title}`);
  for (const deck of result.proposal.decks) {
    const total = deck.cards.reduce((s, c) => s + c.count, 0);
    console.log(`  - ${deck.name} (${deck.colorIdentity}): ${total} cards`);
  }
  console.log(`[weekly-battlebox-scan] Wrote ${path.basename(OUT_JSON_PATH)} and ${path.basename(OUT_MD_PATH)}`);
}

main().catch((err) => {
  console.error("[weekly-battlebox-scan] Fatal error:", err);
  process.exit(1);
});
