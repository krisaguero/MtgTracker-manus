import type { Express, Request, Response } from "express";
import {
  buildCompressedLogPrompt,
  buildFallbackNarration,
} from "../../client/src/lib/duel/storyNarrator.js";
import type {
  DuelSimulationResult,
  NarratorPersona,
} from "../../client/src/lib/duel/types.js";

const VALID_PERSONAS: NarratorPersona[] = [
  "90s Fantasy Novel",
  "Esports Shoutcaster",
  "Dark Phyrexian Chronicler",
  "Starfleet Tactical Log",
];

export async function generateDuelNarration(
  simulation: DuelSimulationResult,
  persona: NarratorPersona
) {
  const fallback = buildFallbackNarration(simulation, persona);
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return fallback;
  }

  try {
    const prompt = buildCompressedLogPrompt(simulation);
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0.7,
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content: `You are an MTG battle chronicler in the "${persona}" style. Narrate only the exact events and life totals in the combat log without inventing cards. Return concise turn-by-turn commentary.`,
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      return fallback;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return fallback;
    }

    return {
      ...fallback,
      source: "llm" as const,
      summary: text,
    };
  } catch {
    return fallback;
  }
}

export function registerDuelNarrateRoute(app: Express): void {
  app.post(
    ["/api/duel/narrate", "/duel/narrate"],
    async (req: Request, res: Response) => {
      const body = req.body as {
        simulation?: DuelSimulationResult;
        persona?: NarratorPersona;
      };

      if (!body?.simulation || !Array.isArray(body.simulation.combat_log)) {
        return res
          .status(400)
          .json({ error: "A valid simulation payload with combat_log is required." });
      }

      const persona = VALID_PERSONAS.includes(body.persona as NarratorPersona)
        ? (body.persona as NarratorPersona)
        : "90s Fantasy Novel";

      const narration = await generateDuelNarration(body.simulation, persona);
      return res.json({ narration });
    }
  );
}
