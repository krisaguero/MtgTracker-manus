import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GEMINI_ENDPOINT,
  REFERENCE_URLS,
  assertCandidateIsNovel,
  assertPodIsNovel,
  assertWeeklyPodContinuation,
  buildGeminiPrompt,
  buildEditorialPrompt,
  generateAndPublishDailyIdea,
  mergeEditorialDrafts,
  mergeProjectIdeas,
  getPacificDateKey,
  getPacificWeekKey,
  isLatePacificWeek,
  normalizeDraft,
  normalizeEditorialDraft,
  normalizePodDraft,
  parseLiveBattleBoxDecks,
  requestGeminiCandidate,
  requestGeminiEditorialDraft,
  validateWithScryfall,
} from "./daily-gemini-idea.mjs";

afterEach(() => {
  vi.useRealTimers();
});

function validRawDraft() {
  return {
    title: "Mirewood Muster",
    concept: "A casual creature deck that turns small tokens into a steady board-wide attack.",
    colorIdentity: ["B", "G"],
    archetype: "Golgari token swarm",
    playPattern: "Build a wide board with token makers, then convert the extra bodies into a decisive combat step.",
    cards: [
      ...Array.from({ length: 9 }, (_, index) => ({ name: `Test Spell ${index + 1}`, count: 4, role: "spell" })),
      { name: "Forest", count: 12, role: "land" },
      { name: "Swamp", count: 12, role: "land" },
    ],
  };
}

function secondRawDraft() {
  return {
    title: "Skyglass Squadron",
    concept: "A casual flyers deck that uses small evasive creatures and protective tricks to win combat in the air.",
    colorIdentity: ["W", "U"],
    archetype: "Azorius flyers",
    playPattern: "Deploy evasive threats, defend the best attacker, and keep pressure on while trading efficiently below.",
    cards: [
      ...Array.from({ length: 9 }, (_, index) => ({ name: `Test Blue Spell ${index + 1}`, count: 4, role: "spell" })),
      { name: "Island", count: 12, role: "land" },
      { name: "Plains", count: 12, role: "land" },
    ],
  };
}

function thirdRawDraft() {
  return {
    title: "Embertrail Rush",
    concept: "A red creature rush that rewards attacking early and keeps the pod's games moving.",
    colorIdentity: ["R"],
    archetype: "Mono-red go-wide aggro",
    playPattern: "Curve out with efficient attackers, use combat tricks sparingly, and finish before slower engines take over.",
    cards: [
      ...Array.from({ length: 9 }, (_, index) => ({ name: `Test Red Spell ${index + 1}`, count: 4, role: "spell" })),
      { name: "Mountain", count: 24, role: "land" },
    ],
  };
}

function validProjectIdea() {
  return {
    projectType: "refine_existing",
    title: "Give Archive Deck 1 a clearer opening plan",
    relatedDeckTitles: ["Archive Deck 1"],
    rationale: "A focused opening plan could make the existing public list easier for new players to pilot.",
    suggestedNextStep: "Review the deck's first three turns and write a short sequencing guide.",
  };
}

function validEditorialRaw() {
  return {
    title: "Mire & Sky: Two Roads Through the Wilds",
    dek: "A friendly look at the pod's two-deck core and the old card flavor that sparks its mood.",
    bodyMarkdown: "## Two sides of the same trail\n\nThe cards point toward a storybook mood without claiming a particular event or outcome. [Test Spell 1] offers a tiny window into that older texture.\n\nTry the decks as a friendly duel, then compare the different ways they build a board.",
    loreMode: "card_flavor_grounded",
    sourceCardNames: ["Test Spell 1"],
    supportAngle: "A future Gumroad-supported printable play kit could offer a tidy table guide if the owner decides to make one.",
  };
}

function validPodRawDraft() {
  return {
    boxTitle: "Mire & Sky",
    boxTheme: "A public-reference-inspired casual duel pod pairing Golgari tokens against Azorius flyers.",
    decks: [validRawDraft(), secondRawDraft()],
    projectIdeas: [validProjectIdea()],
  };
}

function podWithThirdDeck() {
  return { ...validPodRawDraft(), decks: [...validPodRawDraft().decks, thirdRawDraft()] };
}

function podWithFourthDeck() {
  return {
    ...podWithThirdDeck(),
    decks: [...podWithThirdDeck().decks, { ...thirdRawDraft(), title: "Ashen Road", archetype: "Mono-red spell tempo" }],
  };
}

function storedEntry(rawPod = validPodRawDraft()) {
  const pod = normalizePodDraft(rawPod);
  return {
    boxTitle: pod.boxTitle,
    boxTheme: pod.boxTheme,
    decks: pod.decks.map((deck) => ({
      ...deck,
      status: "Unreviewed Gemini candidate",
      validation: { deckSize: 60, spells: 36, lands: 24 },
    })),
  };
}

function validReference() {
  return [
    "## Live Battle Box — 71 decks",
    "### 1. [Existing Muster Deck](https://example.com/existing)",
    ...Array.from({ length: 9 }, (_, index) => `- 4x Test Spell ${index + 1}`),
    "- 12x Forest",
    "- 12x Swamp",
    "## Live Brawlternative shelf",
    "### [Not part of this comparison](https://example.com/brawl)",
    "- 1x Test Spell 1",
  ].join("\n");
}

function longPublicReference() {
  const deckLines = Array.from({ length: 10 }, (_, index) => [
    `#### ${index + 1}. [Archive Deck ${index + 1}](https://example.com/archive-${index + 1})`,
    `- 4x Archive Card ${index + 1}`,
  ].join("\n"));
  return [
    "# MTG Tracker Battle Box & Gemini Reference",
    "## Live Battle Box — 71 decks",
    ...deckLines,
    "## Live Brawlternative shelf",
    "Public reference content. ".repeat(1_000),
  ].join("\n");
}

const scryfallCards = Object.fromEntries([
  ...Array.from({ length: 9 }, (_, index) => [`Test Spell ${index + 1}`, {
    name: `Test Spell ${index + 1}`,
    type_line: "Creature — Test",
    color_identity: ["B"],
    released_at: "2020-01-01",
    scryfall_uri: `https://scryfall.com/card/test/black-${index + 1}`,
    ...(index === 0 ? { flavor_text: "Old paths still remember the footsteps of heroes." } : {}),
  }]),
  ...Array.from({ length: 9 }, (_, index) => [`Test Blue Spell ${index + 1}`, {
    name: `Test Blue Spell ${index + 1}`,
    type_line: "Creature — Test",
    color_identity: ["U"],
    released_at: "2020-01-01",
    scryfall_uri: `https://scryfall.com/card/test/blue-${index + 1}`,
  }]),
  ...Array.from({ length: 9 }, (_, index) => [`Test Red Spell ${index + 1}`, {
    name: `Test Red Spell ${index + 1}`,
    type_line: "Creature — Test",
    color_identity: ["R"],
    released_at: "2020-01-01",
    scryfall_uri: `https://scryfall.com/card/test/red-${index + 1}`,
  }]),
  ["Forest", { name: "Forest", type_line: "Basic Land — Forest", color_identity: ["G"], released_at: "2020-01-01", scryfall_uri: "https://scryfall.com/card/test/forest" }],
  ["Swamp", { name: "Swamp", type_line: "Basic Land — Swamp", color_identity: ["B"], released_at: "2020-01-01", scryfall_uri: "https://scryfall.com/card/test/swamp" }],
  ["Island", { name: "Island", type_line: "Basic Land — Island", color_identity: ["U"], released_at: "2020-01-01", scryfall_uri: "https://scryfall.com/card/test/island" }],
  ["Plains", { name: "Plains", type_line: "Basic Land — Plains", color_identity: ["W"], released_at: "2020-01-01", scryfall_uri: "https://scryfall.com/card/test/plains" }],
  ["Mountain", { name: "Mountain", type_line: "Basic Land — Mountain", color_identity: ["R"], released_at: "2020-01-01", scryfall_uri: "https://scryfall.com/card/test/mountain" }],
  ["Delver of Secrets", {
    name: "Delver of Secrets // Insectile Aberration",
    card_faces: [{ name: "Delver of Secrets" }, { name: "Insectile Aberration" }],
    type_line: "Creature — Human Wizard // Creature — Human Insect",
    color_identity: ["U"],
    released_at: "2020-01-01",
    scryfall_uri: "https://scryfall.com/card/test/delver",
  }],
  ["Delver of Secrets // Insectile Aberration", {
    name: "Delver of Secrets // Insectile Aberration",
    card_faces: [{ name: "Delver of Secrets" }, { name: "Insectile Aberration" }],
    type_line: "Creature — Human Wizard // Creature — Human Insect",
    color_identity: ["U"],
    released_at: "2020-01-01",
    scryfall_uri: "https://scryfall.com/card/test/delver",
  }],
  ["Delver of Secrets // Unrelated Aberration", {
    name: "Delver of Secrets // Insectile Aberration",
    card_faces: [{ name: "Delver of Secrets" }, { name: "Insectile Aberration" }],
    type_line: "Creature — Human Wizard // Creature — Human Insect",
    color_identity: ["U"],
    released_at: "2020-01-01",
    scryfall_uri: "https://scryfall.com/card/test/delver",
  }],
]);

function mockScryfallFetch({ releasedAt, missingCard, printings = {}, futureNamedCards = new Set(), malformedCards = new Set(), mismatchedCards = new Set() } = {}) {
  const oracleIds = new Map(Object.keys(scryfallCards).map((name) => [name, `oracle-${name}`]));
  return async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/cards/named")) {
      const cardName = url.searchParams.get("exact");
      const card = scryfallCards[cardName];
      if (!card || cardName === missingCard) {
        return { ok: false, status: 404, json: async () => ({ details: "No exact match found." }) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ...card,
          ...(malformedCards.has(cardName) ? { oracle_id: undefined } : { oracle_id: oracleIds.get(cardName) }),
          ...(futureNamedCards.has(cardName) ? { released_at: "2027-04-09" } : releasedAt ? { released_at: releasedAt } : {}),
        }),
      };
    }
    if (url.pathname.endsWith("/cards/search")) {
      const oracleId = url.searchParams.get("q")?.replace(/^oracleid:/, "");
      const cardName = [...oracleIds.entries()].find(([, id]) => id === oracleId)?.[0];
      const card = cardName && scryfallCards[cardName];
      if (!card || cardName === missingCard) return { ok: false, status: 404, json: async () => ({ details: "No search result." }) };
      const candidates = printings[cardName] ?? [{ ...card, released_at: releasedAt ?? card.released_at }];
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: candidates.map((candidate) => ({
          ...candidate,
          oracle_id: mismatchedCards.has(cardName) ? "spoofed-oracle-id" : oracleId,
        })) }),
      };
    }
    throw new Error(`Unexpected Scryfall URL: ${url.href}`);
  };
}

function mockPublisherFetch({ reference = longPublicReference(), releasedAt, missingCard, draft = validPodRawDraft() } = {}) {
  const cardFetch = mockScryfallFetch({ releasedAt, missingCard });
  return async (input, init = {}) => {
    const url = new URL(String(input));
    if (REFERENCE_URLS.includes(url.href)) return { ok: true, status: 200, text: async () => reference };
    if (url.origin === new URL(GEMINI_ENDPOINT).origin && url.pathname === new URL(GEMINI_ENDPOINT).pathname) {
      const promptText = JSON.parse(init.body).contents[0].parts[0].text;
      const responseDraft = promptText.includes("Draft type:") ? validEditorialRaw() : draft;
      return {
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(responseDraft) }] } }] }),
      };
    }
    if (url.hostname === "api.scryfall.com") return cardFetch(input, init);
    throw new Error(`Unexpected URL in test: ${url.href}`);
  };
}

describe("daily Gemini weekly pod publisher", () => {
  it("uses Pacific dates and Monday-based weekly keys", () => {
    const friday = new Date("2026-12-20T02:00:00.000Z");
    expect(getPacificDateKey(friday)).toBe("2026-12-19");
    expect(getPacificWeekKey(friday)).toBe("2026-12-14");
    expect(getPacificWeekKey(new Date("2026-12-21T20:00:00.000Z"))).toBe("2026-12-21");
    expect(isLatePacificWeek("2026-12-16")).toBe(false);
    expect(isLatePacificWeek("2026-12-17")).toBe(true);
    expect(isLatePacificWeek("2026-12-20")).toBe(true);
  });

  it("sets a two-deck weekly core and gives daily continuations the current public pod", () => {
    const initialPrompt = buildGeminiPrompt({
      date: "2026-12-14",
      weekKey: "2026-12-14",
      referenceMarkdown: "PUBLIC REFERENCE CONTENT",
    });
    expect(initialPrompt).toContain("Create a new thematic weekly pod with exactly two balanced core duel decks");
    expect(initialPrompt).toContain("CURRENT WEEKLY POD JSON");
    expect(initialPrompt).toContain("PUBLIC REFERENCE CONTENT");

    const currentPod = normalizePodDraft(validPodRawDraft());
    const continuation = buildGeminiPrompt({
      date: "2026-12-17",
      weekKey: "2026-12-14",
      currentPod,
      projectBacklog: [{ title: "Saved owner project", reviewStatus: "keep" }],
      referenceMarkdown: "PUBLIC REFERENCE CONTENT",
    });
    expect(continuation).toContain("Continue and refine the existing pod for this same week");
    expect(continuation).toContain("Thursday through Sunday");
    expect(continuation).toContain("Mire & Sky");
    expect(continuation).toContain("36 nonland cards");
    expect(continuation).toContain("Unreviewed Gemini candidate");
    expect(continuation).toContain("ignore older procedural instructions");
    expect(continuation).toContain("Never request, read, infer, or include private collection/CSV/inventory data");
    expect(continuation).toContain("Gumroad/kit copy, inventory notes, private-data summaries");
    expect(continuation).toContain("Saved owner project");
    expect(continuation).toContain("owner decisions");
    expect(continuation).not.toContain("GEMINI_API_KEY");
  });

  it("parses only deck lists inside the live Battle Box section", () => {
    const decks = parseLiveBattleBoxDecks(validReference());
    expect(decks).toHaveLength(1);
    expect(decks[0].name).toBe("Existing Muster Deck");
    expect(decks[0].url).toBe("https://example.com/existing");
    expect(decks[0].cards).toHaveLength(11);
    expect(decks[0].cards.find((card) => card.name === "Test Spell 1")?.count).toBe(4);
  });

  it("adds only exact public Battle Box links to the durable project backlog and preserves owner states", () => {
    const curatedDecks = parseLiveBattleBoxDecks(longPublicReference());
    const ideas = normalizePodDraft(validPodRawDraft()).projectIdeas;
    const first = mergeProjectIdeas({ ideas, curatedDecks, weekKey: "2026-12-14", createdAt: "2026-12-19T10:00:00.000Z" });
    expect(first[0].relatedDecks).toEqual([{ title: "Archive Deck 1", url: "https://example.com/archive-1" }]);
    expect(first[0].reviewStatus).toBe("needs_review");

    const ownerReviewed = [{ ...first[0], reviewStatus: "keep", rationale: "Owner-authored decision." }];
    const repeated = mergeProjectIdeas({
      ideas,
      existingProjects: ownerReviewed,
      curatedDecks,
      weekKey: "2026-12-14",
      createdAt: "2026-12-20T10:00:00.000Z",
    });
    expect(repeated).toEqual(ownerReviewed);
    expect(() => mergeProjectIdeas({
      ideas: [{ ...validProjectIdea(), relatedDeckTitles: ["Invented Public Deck"] }],
      curatedDecks,
      weekKey: "2026-12-14",
      createdAt: "2026-12-19T10:00:00.000Z",
    })).toThrow("non-public Battle Box title");
  });

  it("stores only source-checked editorial drafts and never overwrites owner-edited drafts", () => {
    const loreEvidence = [{
      cardName: "Test Spell 1",
      flavorText: "Old paths still remember the footsteps of heroes.",
      url: "https://scryfall.com/card/test/black-1",
    }];
    const first = mergeEditorialDrafts({
      drafts: [{ ...validEditorialRaw(), draftType: "weekly_companion" }],
      weekKey: "2026-12-14",
      createdAt: "2026-12-19T10:00:00.000Z",
      loreEvidence,
    });
    expect(first[0].reviewStatus).toBe("needs_review");
    expect(first[0].sourceCards[0]).toEqual({
      cardName: "Test Spell 1",
      url: "https://scryfall.com/card/test/black-1",
      evidenceExcerpt: "Old paths still remember the footsteps of heroes.",
    });
    expect(first[0].supportDisclosure).toContain("Hypothetical future concept only");
    const ownerEdited = [{ ...first[0], reviewStatus: "refine", bodyMarkdown: "Owner edited draft." }];
    const repeated = mergeEditorialDrafts({
      drafts: [{ ...validEditorialRaw(), title: "Gemini replacement", draftType: "weekly_companion" }],
      existingDrafts: ownerEdited,
      weekKey: "2026-12-14",
      createdAt: "2026-12-20T10:00:00.000Z",
      loreEvidence,
    });
    expect(repeated).toEqual(ownerEdited);
    expect(() => normalizeEditorialDraft({
      ...validEditorialRaw(),
      supportAngle: "A live Gumroad printable kit costs $9.99 at https://example.com",
    }, { draftType: "weekly_companion", weekKey: "2026-12-14", loreEvidence })).toThrow("cannot contain a live product link or price");
    expect(() => normalizeEditorialDraft({
      ...validEditorialRaw(),
      sourceCardNames: ["Unknown Card"],
    }, { draftType: "weekly_companion", weekKey: "2026-12-14", loreEvidence })).toThrow("without verified Scryfall flavor text");
  });

  it("requires exactly 36 spells and 24 lands per deck and 2–4 decks per weekly pod", () => {
    expect(normalizeDraft(validRawDraft()).cards).toHaveLength(11);
    expect(normalizePodDraft(validPodRawDraft()).decks).toHaveLength(2);
    const invalidDeck = validRawDraft();
    invalidDeck.cards[0].count = 3;
    expect(() => normalizeDraft(invalidDeck)).toThrow("exactly 60 cards");
    expect(() => normalizePodDraft({ ...validPodRawDraft(), decks: [validRawDraft()] })).toThrow("2 to 4 distinct");
    expect(() => normalizePodDraft({ ...validPodRawDraft(), decks: Array(5).fill(validRawDraft()) })).toThrow("2 to 4 distinct");
  });

  it("uses the current GenerateContent endpoint, API-key header, and weekly-pod JSON schema", async () => {
    const apiKey = "test-only-key-never-to-be-published";
    let requestUrl;
    let requestInit;
    const candidate = await requestGeminiCandidate({
      apiKey,
      date: "2026-12-17",
      weekKey: "2026-12-14",
      currentPod: normalizePodDraft(validPodRawDraft()),
      referenceMarkdown: "PUBLIC REFERENCE CONTENT",
      fetchImpl: async (url, init) => {
        requestUrl = String(url);
        requestInit = init;
        return {
          ok: true,
          status: 200,
          json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(validPodRawDraft()) }] } }] }),
        };
      },
    });
    expect(requestUrl).toBe(GEMINI_ENDPOINT);
    expect(new URL(requestUrl).search).toBe("");
    expect(requestInit.headers["x-goog-api-key"]).toBe(apiKey);
    const body = JSON.parse(requestInit.body);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.responseJsonSchema.required).toContain("decks");
    expect(body.generationConfig.responseJsonSchema.required).toContain("projectIdeas");
    expect(body.generationConfig.responseJsonSchema.properties.decks.items.required).toContain("cards");
    expect(body.contents[0].parts[0].text).toContain("Weekly pod key (Monday Pacific date): 2026-12-14");
    expect(body.contents[0].parts[0].text).toContain("CURRENT WEEKLY POD JSON");
    expect(body.contents[0].parts[0].text).toContain("PUBLIC REFERENCE CONTENT");
    expect(JSON.stringify(body)).not.toContain(apiKey);
    expect(candidate.boxTitle).toBe("Mire & Sky");
  });

  it("builds an editorial prompt from validated flavor evidence and sends it as JSON-only Gemini output", async () => {
    const apiKey = "editorial-test-key";
    const loreEvidence = [{ cardName: "Test Spell 1", flavorText: "Old paths remember their heroes.", url: "https://scryfall.com/card/test/black-1" }];
    const pod = normalizePodDraft(validPodRawDraft());
    const prompt = buildEditorialPrompt({ draftType: "weekly_roundup", date: "2026-12-20", weekKey: "2026-12-14", pod, loreEvidence });
    expect(prompt).toContain("end-of-week roundup");
    expect(prompt).toContain("Do not invent character histories");
    expect(prompt).toContain("not a live product");
    expect(prompt).toContain("Old paths remember their heroes.");

    let requestInit;
    const result = await requestGeminiEditorialDraft({
      apiKey,
      draftType: "weekly_roundup",
      date: "2026-12-20",
      weekKey: "2026-12-14",
      pod,
      loreEvidence,
      fetchImpl: async (_url, init) => {
        requestInit = init;
        return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(validEditorialRaw()) }] } }] }) };
      },
    });
    expect(requestInit.headers["x-goog-api-key"]).toBe(apiKey);
    expect(JSON.parse(requestInit.body).generationConfig.responseJsonSchema.required).toContain("sourceCardNames");
    expect(JSON.stringify(requestInit.body)).not.toContain(apiKey);
    expect(result.title).toBe(validEditorialRaw().title);
  });

  it("retries transient Gemini 503 responses with bounded backoff", async () => {
    let attempts = 0;
    const delays = [];
    const candidate = await requestGeminiCandidate({
      apiKey: "test-key",
      date: "2026-12-17",
      weekKey: "2026-12-14",
      referenceMarkdown: "reference",
      fetchImpl: async () => {
        attempts += 1;
        if (attempts === 1) return { ok: false, status: 503 };
        return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(validPodRawDraft()) }] } }] }) };
      },
      sleepFn: async (delay) => delays.push(delay),
    });
    expect(attempts).toBe(2);
    expect(delays).toEqual([1_000]);
    expect(candidate.boxTitle).toBe("Mire & Sky");
  });

  it("rejects non-JSON Gemini output and unsuccessful GenerateContent responses", async () => {
    await expect(requestGeminiCandidate({
      apiKey: "test-key",
      date: "2026-12-17",
      weekKey: "2026-12-14",
      referenceMarkdown: "reference",
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "not-json" }] } }] }) }),
    })).rejects.toThrow("not valid JSON");

    await expect(requestGeminiCandidate({
      apiKey: "test-key",
      date: "2026-12-17",
      weekKey: "2026-12-14",
      referenceMarkdown: "reference",
      fetchImpl: async () => ({ ok: false, status: 429 }),
      sleepFn: async () => {},
    })).rejects.toThrow("HTTP 429");
  });

  it("accepts a deck whose Scryfall card types, release dates, and combined color identity match", async () => {
    const validated = await validateWithScryfall(normalizeDraft(validRawDraft()), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    });
    expect(validated.colorIdentity).toEqual(["B", "G"]);
    expect(validated.cards).toHaveLength(11);
    expect(validated.cards.every((card) => card.scryfallUrl?.startsWith("https://scryfall.com/"))).toBe(true);
    expect(validated.loreEvidence[0]).toEqual({
      cardName: "Test Spell 1",
      flavorText: "Old paths still remember the footsteps of heroes.",
      url: "https://scryfall.com/card/test/black-1",
    });
  });

  it("accepts an exact DFC face name and preserves Scryfall's canonical name", async () => {
    const raw = validRawDraft();
    raw.cards[0] = { name: "Delver of Secrets", count: 4, role: "spell" };
    raw.colorIdentity = ["U", "B", "G"];
    const validated = await validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    });
    expect(validated.cards[0].name).toBe("Delver of Secrets // Insectile Aberration");
  });

  it("rejects a name that is not the canonical name or an actual Scryfall face", async () => {
    const raw = validRawDraft();
    raw.cards[0] = { name: "Delver of Secrets // Unrelated Aberration", count: 4, role: "spell" };
    await expect(validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    })).rejects.toThrow("resolved Delver of Secrets // Unrelated Aberration to a different card name");
  });

  it("rejects duplicate rows for one canonical card, including front and full DFC representations", async () => {
    const raw = validRawDraft();
    raw.cards[0] = { name: "Delver of Secrets", count: 2, role: "spell" };
    raw.cards[1].count = 4;
    raw.cards.push({ name: "Delver of Secrets // Insectile Aberration", count: 2, role: "spell" });
    await expect(validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    })).rejects.toThrow("appears in duplicate canonical rows");
  });

  it("applies the copy limit across duplicate canonical representations before rejecting them", async () => {
    const raw = validRawDraft();
    raw.cards[0] = { name: "Delver of Secrets", count: 3, role: "spell" };
    raw.cards[1].count = 3;
    raw.cards.push({ name: "Delver of Secrets // Insectile Aberration", count: 2, role: "spell" });
    await expect(validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    })).rejects.toThrow("exceeds four copies");
  });

  it("paces every Scryfall request", async () => {
    vi.useFakeTimers();
    const sleeps = [];
    await validateWithScryfall(normalizeDraft(validRawDraft()), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async (ms) => { sleeps.push(ms); vi.advanceTimersByTime(ms); },
      minIntervalMs: 600,
      publicationDate: "2026-12-19",
    });
    expect(sleeps).toHaveLength(21);
    expect(sleeps.every((ms) => ms === 600)).toBe(true);
  });

  it("rejects a card whose Scryfall release date is after the publication date", async () => {
    await expect(validateWithScryfall(normalizeDraft(validRawDraft()), {
      fetchImpl: mockScryfallFetch({ releasedAt: "2026-12-20" }),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    })).rejects.toThrow("no verified printing of Test Spell 1 released on or before 2026-12-19");
  });
  it("uses the earliest released same-oracle printing when named resolves to a future Island reprint", async () => {
    const raw = secondRawDraft();
    const validated = await validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch({
        futureNamedCards: new Set(["Island"]),
        printings: {
          Island: [
            { ...scryfallCards.Island, released_at: "1993-01-01", flavor_text: "The first shore remembers." },
            { ...scryfallCards.Island, released_at: "2027-04-09", flavor_text: "A future shore." },
          ],
        },
      }),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    });
    const island = validated.cards.find((card) => card.name === "Island");
    expect(island?.scryfallUrl).toBe("https://scryfall.com/card/test/island");
    expect(validated.loreEvidence).toContainEqual({
      cardName: "Island",
      flavorText: "The first shore remembers.",
      url: "https://scryfall.com/card/test/island",
    });
  });
  it("fails closed for future-only, malformed, and mismatched-oracle printing data", async () => {
    const futureOnly = { ...scryfallCards.Island, released_at: "2027-04-09" };
    await expect(validateWithScryfall(normalizeDraft(secondRawDraft()), {
      fetchImpl: mockScryfallFetch({ printings: { Island: [futureOnly] } }),
      sleepFn: async () => {}, minIntervalMs: 0, publicationDate: "2026-12-19",
    })).rejects.toThrow("no verified printing of Island");
    await expect(validateWithScryfall(normalizeDraft(secondRawDraft()), {
      fetchImpl: mockScryfallFetch({ malformedCards: new Set(["Island"]) }),
      sleepFn: async () => {}, minIntervalMs: 0, publicationDate: "2026-12-19",
    })).rejects.toThrow("omitted oracle identity for Island");
    await expect(validateWithScryfall(normalizeDraft(secondRawDraft()), {
      fetchImpl: mockScryfallFetch({ mismatchedCards: new Set(["Island"]) }),
      sleepFn: async () => {}, minIntervalMs: 0, publicationDate: "2026-12-19",
    })).rejects.toThrow("no verified printing of Island");
  });

  it("rejects more than four copies of a nonbasic card", async () => {
    const raw = validRawDraft();
    raw.cards[0].count = 5;
    raw.cards[1].count = 3;
    await expect(validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    })).rejects.toThrow("exceeds four copies");
  });

  it("rejects candidate color identity that does not match Scryfall", async () => {
    const raw = validRawDraft();
    raw.colorIdentity = ["B"];
    await expect(validateWithScryfall(normalizeDraft(raw), {
      fetchImpl: mockScryfallFetch(),
      sleepFn: async () => {},
      minIntervalMs: 0,
      publicationDate: "2026-12-19",
    })).rejects.toThrow("does not match Scryfall identity");
  });

  it("rejects candidates that overlap curated lists and duplicate builds inside a pod", () => {
    const candidate = normalizeDraft(validRawDraft());
    expect(() => assertCandidateIsNovel(candidate, parseLiveBattleBoxDecks(validReference()))).toThrow("too similar to published deck");
    const pod = normalizePodDraft(validPodRawDraft());
    expect(assertPodIsNovel(pod, parseLiveBattleBoxDecks(longPublicReference()))).toBe(true);
    const duplicatePod = validPodRawDraft();
    duplicatePod.decks[1] = { ...duplicatePod.decks[0], title: "Different Name, Same Build" };
    expect(() => assertPodIsNovel(normalizePodDraft(duplicatePod), parseLiveBattleBoxDecks(longPublicReference()))).toThrow("repeats a color-identity/archetype build");
  });

  it("compares canonical double-faced names against curated front-face names for novelty", () => {
    const candidate = { title: "Candidate", cards: [{ name: "Delver of Secrets // Insectile Aberration", count: 4 }] };
    const published = { name: "Published Lookalike", cards: [{ name: "Delver of Secrets", count: 4 }] };
    expect(() => assertCandidateIsNovel(candidate, [published])).toThrow("too similar to published deck");
  });

  it("starts each new week with two decks and only appends one optional deck Thu–Sun", () => {
    const twoDecks = normalizePodDraft(validPodRawDraft());
    const threeDecks = normalizePodDraft(podWithThirdDeck());
    const fourDecks = normalizePodDraft(podWithFourthDeck());
    const previousTwo = storedEntry();
    expect(assertWeeklyPodContinuation(twoDecks, null, "2026-12-17")).toBe(true);
    expect(() => assertWeeklyPodContinuation(threeDecks, null, "2026-12-17")).toThrow("start with exactly two");
    expect(assertWeeklyPodContinuation(twoDecks, previousTwo, "2026-12-16")).toBe(true);
    expect(() => assertWeeklyPodContinuation(threeDecks, previousTwo, "2026-12-16")).toThrow("only Thursday through Sunday");
    expect(assertWeeklyPodContinuation(threeDecks, previousTwo, "2026-12-17")).toBe(true);
    expect(() => assertWeeklyPodContinuation(fourDecks, previousTwo, "2026-12-17")).toThrow("at most one deck");
    expect(assertWeeklyPodContinuation(fourDecks, storedEntry(podWithThirdDeck()), "2026-12-20")).toBe(true);
    expect(() => assertWeeklyPodContinuation(twoDecks, storedEntry(podWithThirdDeck()), "2026-12-20")).toThrow("cannot remove a deck");
  });

  it("keeps weekly pod title, theme, and existing deck identities stable", () => {
    const previous = storedEntry();
    const changedTitle = { ...validPodRawDraft(), boxTitle: "A Different Pod" };
    const changedCore = validPodRawDraft();
    changedCore.decks[0] = { ...changedCore.decks[0], title: "Renamed Core Deck" };
    expect(() => assertWeeklyPodContinuation(normalizePodDraft(changedTitle), previous, "2026-12-17")).toThrow("same weekly pod title");
    expect(() => assertWeeklyPodContinuation(normalizePodDraft(changedCore), previous, "2026-12-17")).toThrow("preserve the identity");
  });

  it("does not mistake basic lands for repeated nonbasic cards during novelty checks", () => {
    const candidate = normalizeDraft(validRawDraft());
    const distinctDeck = { name: "Different Deck", cards: [
      { name: "Forest", count: 24 },
      { name: "Swamp", count: 24 },
      { name: "Unrelated Creature", count: 4 },
    ] };
    expect(assertCandidateIsNovel(candidate, [distinctDeck])).toBe(true);
  });

  it("publishes a single week-keyed two-deck core and skips duplicate same-day runs", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-publish-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    const now = new Date("2026-12-20T02:00:00.000Z");
    try {
      const result = await generateAndPublishDailyIdea({
        apiKey: "test-only-key-never-to-be-published",
        now,
        outputPath,
        fetchImpl: mockPublisherFetch(),
        sleepFn: async () => {},
      });
      expect(result.status).toBe("published");
      expect(result.date).toBe("2026-12-19");
      expect(result.weekKey).toBe("2026-12-14");
      expect(result.entry.id).toBe("2026-12-14");
      expect(result.entry.lastUpdatedDate).toBe("2026-12-19");
      expect(result.entry.status).toBe("Unreviewed Gemini candidate");
      expect(result.entry.boxTitle).toBe("Mire & Sky");
      expect(result.entry.decks).toHaveLength(2);
      expect(result.entry.decks.every((deck) => deck.status === "Unreviewed Gemini candidate")).toBe(true);
      expect(result.entry.validation.distinctFromCuratedBattleBox).toBe(true);

      const written = fs.readFileSync(outputPath, "utf8");
      const parsed = JSON.parse(written);
      expect(parsed.schemaVersion).toBe(3);
      expect(parsed.entries).toHaveLength(1);
      expect(parsed.entries[0].weekKey).toBe("2026-12-14");
      expect(parsed.entries[0].decks).toHaveLength(2);
      expect(parsed.projects).toHaveLength(1);
      expect(parsed.projects[0].reviewStatus).toBe("needs_review");
      expect(parsed.projects[0].relatedDecks[0]).toEqual({ title: "Archive Deck 1", url: "https://example.com/archive-1" });
      expect(parsed.editorialDrafts).toHaveLength(1);
      expect(parsed.editorialDrafts[0].draftType).toBe("weekly_companion");
      expect(parsed.editorialDrafts[0].reviewStatus).toBe("needs_review");
      expect(parsed.editorialDrafts[0].sourceCards[0].url).toBe("https://scryfall.com/card/test/black-1");
      expect(parsed.editorialDrafts[0].supportDisclosure).toContain("Hypothetical future concept only");
      expect(written).not.toContain("test-only-key-never-to-be-published");
      expect(fs.existsSync(`${outputPath}.tmp`)).toBe(false);

      const duplicate = await generateAndPublishDailyIdea({
        apiKey: "",
        now,
        outputPath,
        fetchImpl: async () => { throw new Error("The idempotent path must not fetch"); },
      });
      expect(duplicate.status).toBe("already-updated");
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("updates the existing weekly entry on the next day instead of creating another pod", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-update-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    try {
      const first = await generateAndPublishDailyIdea({
        apiKey: "test-key",
        now: new Date("2026-12-20T02:00:00.000Z"),
        outputPath,
        fetchImpl: mockPublisherFetch(),
        sleepFn: async () => {},
      });
      const ownerReviewed = JSON.parse(fs.readFileSync(outputPath, "utf8"));
      ownerReviewed.projects[0].reviewStatus = "keep";
      ownerReviewed.editorialDrafts[0].reviewStatus = "refine";
      ownerReviewed.editorialDrafts[0].bodyMarkdown = "Owner-edited draft stays intact.";
      fs.writeFileSync(outputPath, JSON.stringify(ownerReviewed, null, 2));
      const second = await generateAndPublishDailyIdea({
        apiKey: "test-key",
        now: new Date("2026-12-21T02:00:00.000Z"),
        outputPath,
        fetchImpl: mockPublisherFetch(),
        sleepFn: async () => {},
      });
      const publication = JSON.parse(fs.readFileSync(outputPath, "utf8"));
      expect(first.weekKey).toBe(second.weekKey);
      expect(second.status).toBe("updated");
      expect(second.date).toBe("2026-12-20");
      expect(publication.entries).toHaveLength(1);
      expect(publication.entries[0].weekKey).toBe("2026-12-14");
      expect(publication.entries[0].lastUpdatedDate).toBe("2026-12-20");
      expect(publication.entries[0].createdAt).toBe(first.entry.createdAt);
      expect(publication.entries[0].decks).toHaveLength(2);
      expect(publication.projects).toHaveLength(1);
      expect(publication.projects[0].reviewStatus).toBe("keep");
      expect(publication.editorialDrafts).toHaveLength(2);
      expect(publication.editorialDrafts.find((draft) => draft.draftType === "weekly_companion").reviewStatus).toBe("refine");
      expect(publication.editorialDrafts.find((draft) => draft.draftType === "weekly_companion").bodyMarkdown).toBe("Owner-edited draft stays intact.");
      expect(publication.editorialDrafts.find((draft) => draft.draftType === "weekly_roundup").reviewStatus).toBe("needs_review");
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("does not write a partial weekly pod when Scryfall rejects the second deck", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-invalid-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    try {
      await expect(generateAndPublishDailyIdea({
        apiKey: "test-only-key",
        now: new Date("2026-12-20T02:00:00.000Z"),
        outputPath,
        fetchImpl: mockPublisherFetch({ missingCard: "Test Blue Spell 1" }),
        sleepFn: async () => {},
      })).rejects.toThrow("could not verify exact card name");
      expect(fs.existsSync(outputPath)).toBe(false);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("corrects an initial 58-card pod on a bounded retry and publishes only the corrected candidate", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-retry-success-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    const invalid58 = validPodRawDraft();
    invalid58.decks[0] = { ...invalid58.decks[0], cards: invalid58.decks[0].cards.map((card, index) => index === 0 ? { ...card, count: 2 } : card) };
    const prompts = [];
    let candidateCalls = 0;
    const baseFetch = mockPublisherFetch({ draft: validPodRawDraft() });
    const fetchImpl = async (input, init = {}) => {
      const url = new URL(String(input));
      if (url.origin === new URL(GEMINI_ENDPOINT).origin && url.pathname === new URL(GEMINI_ENDPOINT).pathname) {
        const prompt = JSON.parse(init.body).contents[0].parts[0].text;
        if (!prompt.includes("Draft type:")) {
          prompts.push(prompt);
          candidateCalls += 1;
          const responseDraft = candidateCalls === 1 ? invalid58 : validPodRawDraft();
          return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(responseDraft) }] } }] }) };
        }
      }
      return baseFetch(input, init);
    };
    try {
      const result = await generateAndPublishDailyIdea({
        apiKey: "test-only-key",
        now: new Date("2026-12-20T02:00:00.000Z"),
        outputPath,
        fetchImpl,
        sleepFn: async () => {},
      });
      expect(result.status).toBe("published");
      expect(candidateCalls).toBe(2);
      expect(prompts[1]).toContain("PREVIOUS CANDIDATE VALIDATION FEEDBACK");
      expect(prompts[1]).toContain("exactly 60 cards (36 spells + 24 lands)");
      const publication = JSON.parse(fs.readFileSync(outputPath, "utf8"));
      expect(publication.entries[0].decks[0].validation.deckSize).toBe(60);
      expect(publication.entries[0].decks[0].cards.reduce((sum, card) => sum + card.count, 0)).toBe(60);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });

  it("exhausts bounded retries for an invalid candidate without publishing", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-retry-fail-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    const invalid58 = validPodRawDraft();
    invalid58.decks[0] = { ...invalid58.decks[0], cards: invalid58.decks[0].cards.map((card, index) => index === 0 ? { ...card, count: 2 } : card) };
    let candidateCalls = 0;
    const prompts = [];
    const baseFetch = mockPublisherFetch({ draft: validPodRawDraft() });
    const fetchImpl = async (input, init = {}) => {
      const url = new URL(String(input));
      if (url.origin === new URL(GEMINI_ENDPOINT).origin && url.pathname === new URL(GEMINI_ENDPOINT).pathname) {
        const prompt = JSON.parse(init.body).contents[0].parts[0].text;
        if (!prompt.includes("Draft type:")) {
          prompts.push(prompt);
          candidateCalls += 1;
          return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(invalid58) }] } }] }) };
        }
      }
      return baseFetch(input, init);
    };
    try {
      await expect(generateAndPublishDailyIdea({
        apiKey: "test-only-key",
        now: new Date("2026-12-20T02:00:00.000Z"),
        outputPath,
        fetchImpl,
        sleepFn: async () => {},
      })).rejects.toThrow("exactly 60 cards");
      expect(candidateCalls).toBe(3);
      expect(prompts[2]).toContain("PREVIOUS CANDIDATE VALIDATION FEEDBACK");
      expect(fs.existsSync(outputPath)).toBe(false);
    } finally {
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
  it("publishes the validated pod when editorial normalization fails and retries the missing draft the same day", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-editorial-isolation-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    const baseFetch = mockPublisherFetch();
    let editorialCalls = 0;
    const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = async (input, init = {}) => {
      const url = new URL(String(input));
      if (url.origin === new URL(GEMINI_ENDPOINT).origin && url.pathname === new URL(GEMINI_ENDPOINT).pathname) {
        const prompt = JSON.parse(init.body).contents[0].parts[0].text;
        if (prompt.includes("Draft type:")) {
          editorialCalls += 1;
          const editorial = editorialCalls === 1
            ? { ...validEditorialRaw(), supportAngle: "A future idea without the required support detail." }
            : validEditorialRaw();
          return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(editorial) }] } }] }) };
        }
      }
      return baseFetch(input, init);
    };
    try {
      const first = await generateAndPublishDailyIdea({
        apiKey: "test-only-key",
        now: new Date("2026-12-20T02:00:00.000Z"),
        outputPath,
        fetchImpl,
        sleepFn: async () => {},
      });
      expect(first.status).toBe("published");
      expect(JSON.parse(fs.readFileSync(outputPath, "utf8")).editorialDrafts).toEqual([]);
      expect(warnings).toHaveBeenCalledWith(expect.stringContaining("Editorial weekly_companion skipped"));
      expect(warnings.mock.calls.join(" ")).not.toContain("test-only-key");

      const second = await generateAndPublishDailyIdea({
        apiKey: "test-only-key",
        now: new Date("2026-12-20T02:00:00.000Z"),
        outputPath,
        fetchImpl,
        sleepFn: async () => {},
      });
      expect(second.status).toBe("updated");
      const publication = JSON.parse(fs.readFileSync(outputPath, "utf8"));
      expect(publication.entries).toHaveLength(1);
      expect(publication.entries[0].decks).toHaveLength(2);
      expect(publication.editorialDrafts).toHaveLength(1);
      expect(publication.editorialDrafts[0].draftType).toBe("weekly_companion");
    } finally {
      warnings.mockRestore();
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
  it("processes Sunday editorial drafts independently when the companion request fails", async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "daily-gemini-editorial-sunday-"));
    const outputPath = path.join(directory, "dailyGeminiIdeas.json");
    const baseFetch = mockPublisherFetch();
    const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchImpl = async (input, init = {}) => {
      const url = new URL(String(input));
      if (url.origin === new URL(GEMINI_ENDPOINT).origin && url.pathname === new URL(GEMINI_ENDPOINT).pathname) {
        const prompt = JSON.parse(init.body).contents[0].parts[0].text;
        if (prompt.includes("Draft type: weekly_companion")) return { ok: false, status: 503 };
        if (prompt.includes("Draft type: weekly_roundup")) {
          return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(validEditorialRaw()) }] } }] }) };
        }
      }
      return baseFetch(input, init);
    };
    try {
      const result = await generateAndPublishDailyIdea({
        apiKey: "test-only-key",
        now: new Date("2026-12-21T02:00:00.000Z"),
        outputPath,
        fetchImpl,
        sleepFn: async () => {},
      });
      expect(result.status).toBe("published");
      const publication = JSON.parse(fs.readFileSync(outputPath, "utf8"));
      expect(publication.entries[0].decks).toHaveLength(2);
      expect(publication.editorialDrafts.map((draft) => draft.draftType)).toEqual(["weekly_roundup"]);
      expect(warnings).toHaveBeenCalledWith(expect.stringContaining("Editorial weekly_companion skipped"));
    } finally {
      warnings.mockRestore();
      fs.rmSync(directory, { recursive: true, force: true });
    }
  });
});
