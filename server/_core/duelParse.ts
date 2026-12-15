import fs from "fs";
import path from "path";
import type { Express, Request, Response } from "express";

export interface CustomSetCardEntry {
  name: string;
  set: string;
  set_name: string;
  decklists: string[];
  source: "local_custom_override";
}

export interface CustomSetCardsRegistry {
  version: string;
  cards: Record<string, CustomSetCardEntry>;
}

export interface ParsedDuelCard {
  quantity: number;
  name: string;
  customCard?: CustomSetCardEntry;
}

export interface DuelParseResult {
  cards: ParsedDuelCard[];
  resolvedCustomCards: CustomSetCardEntry[];
  unresolvedCustomCount: number;
  totalCount: number;
}

const REGISTRY_PATH = path.resolve(
  process.cwd(),
  "client",
  "public",
  "data",
  "custom-set-cards.json"
);

let cachedRegistry: CustomSetCardsRegistry | null = null;

export function loadCustomSetCards(
  registryPath = REGISTRY_PATH
): CustomSetCardsRegistry {
  if (cachedRegistry && registryPath === REGISTRY_PATH) {
    return cachedRegistry;
  }
  const raw = fs.readFileSync(registryPath, "utf-8");
  const parsed = JSON.parse(raw) as CustomSetCardsRegistry;
  if (registryPath === REGISTRY_PATH) {
    cachedRegistry = parsed;
  }
  return parsed;
}

export function parseDuelDecklist(
  decklistText: string,
  registry: CustomSetCardsRegistry = loadCustomSetCards()
): DuelParseResult {
  const byLowerName = new Map<string, CustomSetCardEntry>();
  for (const entry of Object.values(registry.cards)) {
    byLowerName.set(entry.name.toLowerCase(), entry);
  }

  const cards: ParsedDuelCard[] = [];
  const resolvedMap = new Map<string, CustomSetCardEntry>();
  let totalCount = 0;

  for (const rawLine of decklistText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//") || line.startsWith("#")) {
      continue;
    }
    const match = /^(\d+)x?\s+(.+)$/i.exec(line);
    if (!match) {
      continue;
    }
    const quantity = Number.parseInt(match[1], 10);
    const name = match[2].trim();
    if (!Number.isFinite(quantity) || quantity <= 0 || !name) {
      continue;
    }

    const customCard = byLowerName.get(name.toLowerCase());
    if (customCard) {
      resolvedMap.set(customCard.name, customCard);
    }

    cards.push({
      quantity,
      name: customCard?.name ?? name,
      ...(customCard ? { customCard } : {}),
    });
    totalCount += quantity;
  }

  return {
    cards,
    resolvedCustomCards: Array.from(resolvedMap.values()),
    unresolvedCustomCount: 0,
    totalCount,
  };
}

export function registerDuelParseRoute(app: Express): void {
  app.post(["/api/duel/parse", "/duel/parse"], (req: Request, res: Response) => {
    const body = req.body as { decklist?: unknown } | undefined;
    if (!body || typeof body.decklist !== "string" || !body.decklist.trim()) {
      res.status(400).json({ error: "Missing non-empty 'decklist' string." });
      return;
    }

    try {
      const result = parseDuelDecklist(body.decklist);
      res.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to parse decklist.";
      res.status(500).json({ error: message });
    }
  });
}
