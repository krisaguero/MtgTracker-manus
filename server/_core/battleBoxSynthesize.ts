import type { Express, Request, Response } from "express";

type MtgColor = "W" | "U" | "B" | "R" | "G";

interface CandidateCardInput {
  name: string;
  quantity?: number;
  setCode?: string;
  colors?: MtgColor[];
  role?: "spell" | "land";
}

interface SynthesizedDeckCard {
  name: string;
  quantity: number;
  role: "spell" | "land";
}

interface SynthesizedEngine {
  card: string;
  reason: string;
}

const VALID_COLORS: MtgColor[] = ["W", "U", "B", "R", "G"];
const BASIC_LAND_BY_COLOR: Record<MtgColor, string> = {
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
]);

const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "llama-3.3-70b-versatile",
] as const;

function stableHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function registerBattleBoxSynthesizeRoute(app: Express): void {
  app.post("/api/battle-box/synthesize", async (req: Request, res: Response) => {
    const groqApiKey = process.env.GROQ_API_KEY?.trim();
    if (!groqApiKey) {
      return res.status(503).json({ fallback: true });
    }

    const rawCandidates: CandidateCardInput[] = Array.isArray(req.body?.candidates)
      ? req.body.candidates
      : Array.isArray(req.body?.inventory)
        ? req.body.inventory
        : [];
    const theme = typeof req.body?.theme === "string" ? req.body.theme : "auto";
    const targetCount = Number(req.body?.targetCount) > 0 ? Math.floor(Number(req.body.targetCount)) : 60;

    if (rawCandidates.length === 0 || targetCount !== 60) {
      return res.status(503).json({ fallback: true });
    }

    const candidateMap = new Map<
      string,
      { name: string; quantity: number; setCode: string; colors: MtgColor[] }
    >();

    for (const item of rawCandidates) {
      const name = String(item?.name ?? "").trim();
      if (!name) continue;
      const qty = Math.max(1, Math.floor(Number(item?.quantity ?? 1) || 1));
      const key = name.toLowerCase();
      const existing = candidateMap.get(key);
      const colors = Array.isArray(item?.colors)
        ? item.colors.filter((c): c is MtgColor => VALID_COLORS.includes(c))
        : [];
      if (existing) {
        existing.quantity += qty;
        for (const c of colors) {
          if (!existing.colors.includes(c)) existing.colors.push(c);
        }
      } else {
        candidateMap.set(key, {
          name,
          quantity: qty,
          setCode: String(item?.setCode ?? "").trim().toUpperCase(),
          colors,
        });
      }
    }

    if (candidateMap.size === 0) {
      return res.status(503).json({ fallback: true });
    }

    const candidateList = Array.from(candidateMap.values())
      .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
      .slice(0, 180);

    try {
      const requestMessages = [
        {
          role: "system",
          content:
            "You are an expert Magic: The Gathering Battle Box deckbuilder. Build a 60-card deck using ONLY card names from the provided candidates list (plus basic lands Plains, Island, Swamp, Mountain, Forest if needed to reach 60). Respect each candidate's available quantity (max 4 per non-basic). Return valid JSON with keys: title (string), rpgClass (string), colors (array of W/U/B/R/G), summary (string), engines (array of exactly 3 objects with { card, reason }), and cards (array of { name, quantity, role: 'spell' | 'land' }) whose quantities sum to 60.",
        },
        {
          role: "user",
          content: JSON.stringify({
            theme,
            targetCount: 60,
            candidates: candidateList.map((c) => ({
              name: c.name,
              available: c.quantity,
              setCode: c.setCode || undefined,
            })),
          }),
        },
      ];

      let groqResponse: Awaited<ReturnType<typeof fetch>> | null = null;
      for (const model of GROQ_MODELS) {
        const candidateResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqApiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.3,
            max_completion_tokens: 4096,
            response_format: { type: "json_object" },
            messages: requestMessages,
          }),
        });
        groqResponse = candidateResponse;
        if (candidateResponse.status !== 404) {
          break;
        }
      }

      if (!groqResponse || !groqResponse.ok) {
        return res.status(503).json({ fallback: true });
      }

      const groqJson = (await groqResponse.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = groqJson?.choices?.[0]?.message?.content;
      if (!content) {
        return res.status(503).json({ fallback: true });
      }

      const parsed = JSON.parse(content) as {
        title?: string;
        rpgClass?: string;
        colors?: string[];
        summary?: string;
        engines?: Array<{ card?: string; reason?: string }>;
        cards?: Array<{ name?: string; quantity?: number; role?: string }>;
      };

      const rawCards = Array.isArray(parsed?.cards) ? parsed.cards : [];
      const mergedCards = new Map<string, SynthesizedDeckCard>();
      let runningTotal = 0;

      for (const entry of rawCards) {
        if (runningTotal >= 60) break;
        const rawName = String(entry?.name ?? "").trim();
        if (!rawName) continue;
        const lower = rawName.toLowerCase();
        const isBasic = BASIC_LAND_SET.has(lower);
        const candidate = candidateMap.get(lower);
        if (!candidate && !isBasic) continue;

        const canonicalName = candidate?.name ?? rawName;
        const maxAllowed = isBasic ? 60 : Math.min(4, candidate!.quantity);
        const requestedQty = Math.max(1, Math.floor(Number(entry?.quantity ?? 1) || 1));
        const existing = mergedCards.get(lower);
        const alreadyTaken = existing?.quantity ?? 0;
        const take = Math.min(requestedQty, maxAllowed - alreadyTaken, 60 - runningTotal);
        if (take <= 0) continue;

        const role: "spell" | "land" =
          isBasic || entry?.role === "land" ? "land" : "spell";

        if (existing) {
          existing.quantity += take;
        } else {
          mergedCards.set(lower, { name: canonicalName, quantity: take, role });
        }
        runningTotal += take;
      }

      if (runningTotal === 0) {
        return res.status(503).json({ fallback: true });
      }

      const deckColors = Array.isArray(parsed?.colors)
        ? parsed.colors.filter((c): c is MtgColor => VALID_COLORS.includes(c as MtgColor))
        : [];
      const resolvedColors: MtgColor[] = deckColors.length > 0 ? deckColors : ["R", "G"];
      let colorIdx = 0;

      while (runningTotal < 60) {
        const color = resolvedColors[colorIdx % resolvedColors.length];
        const basicName = BASIC_LAND_BY_COLOR[color];
        const key = basicName.toLowerCase();
        const existing = mergedCards.get(key);
        if (existing) {
          existing.quantity += 1;
        } else {
          mergedCards.set(key, { name: basicName, quantity: 1, role: "land" });
        }
        runningTotal += 1;
        colorIdx += 1;
      }

      const cards = Array.from(mergedCards.values());
      const totalCards = cards.reduce((sum, c) => sum + c.quantity, 0);
      if (totalCards !== 60) {
        return res.status(503).json({ fallback: true });
      }

      const nonlandCount = cards
        .filter((c) => c.role === "spell")
        .reduce((sum, c) => sum + c.quantity, 0);
      const landCount = totalCards - nonlandCount;
      const colorIdentity = resolvedColors.join("/");
      const rpgClass = String(parsed?.rpgClass ?? "Groq Surplus Tactician").trim() || "Groq Surplus Tactician";
      const title = String(parsed?.title ?? `${rpgClass} (${colorIdentity})`).trim() || `${rpgClass} (${colorIdentity})`;
      const leadCardName =
        cards.find((c) => c.role === "spell")?.name ?? cards[0]?.name ?? "Plains";

      const rawEngines = Array.isArray(parsed?.engines) ? parsed.engines : [];
      const engines: SynthesizedEngine[] = rawEngines
        .filter((e) => e && typeof e.card === "string" && typeof e.reason === "string")
        .slice(0, 3)
        .map((e) => ({ card: e.card!.trim(), reason: e.reason!.trim() }));

      if (engines.length < 3) {
        for (const c of cards.filter((card) => card.role === "spell")) {
          if (engines.length >= 3) break;
          if (!engines.some((e) => e.card.toLowerCase() === c.name.toLowerCase())) {
            engines.push({
              card: c.name,
              reason: `${c.quantity}x surplus engine supporting the ${rpgClass} gameplan.`,
            });
          }
        }
      }

      const setList = Array.from(
        new Set(
          cards
            .map((c) => candidateMap.get(c.name.toLowerCase())?.setCode ?? "")
            .filter(Boolean)
        )
      ).slice(0, 4);

      const signature = stableHash(
        `groq:${theme}:${colorIdentity}:${cards.map((c) => `${c.quantity}x${c.name}`).join("|")}`
      );
      const id = `surplus-groq-${resolvedColors.join("").toLowerCase() || "c"}-${signature}`;

      const deck = {
        id,
        title,
        subtitle: `${colorIdentity} · Groq AI · 60-Card Surplus Box`,
        summary:
          String(parsed?.summary ?? "").trim() ||
          `Synthesized by Groq from your shelf surplus (${nonlandCount} spells + ${landCount} lands).`,
        sourceGroup: "generated-surplus" as const,
        sourceLabel: "Surplus Forge (Groq)",
        boxSets: setList,
        eraLabel: "Shelf Surplus · Groq AI",
        archetype: rpgClass,
        rpgClass,
        playstyles: ["Midrange/Ramp"],
        colors: resolvedColors,
        colorIdentity,
        nonlandCount,
        landCount,
        totalCards: 60,
        leadCardName,
        artCropUrl: `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(
          leadCardName
        )}&format=image&version=art_crop`,
        engines,
        cards,
        cardLinesCount: cards.length,
        proxyCopies: 0,
        sourceUrl: `/battle-box/${id}`,
      };

      return res.status(200).json({ source: "groq", deck });
    } catch {
      return res.status(503).json({ fallback: true });
    }
  });
}
