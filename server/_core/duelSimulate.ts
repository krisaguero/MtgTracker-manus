import type { Express, Request, Response } from "express";
import { loadCustomSetCards } from "./duelParse.js";
import {
  parseClientDecklist,
  type CustomCardMetadata,
} from "../../client/src/lib/duel/deckParser.js";
import {
  runMonteCarloSimulation,
  simulateDuel,
} from "../../client/src/lib/duel/simulatorEngine.js";
import type { DuelFormat, TableTwistId } from "../../client/src/lib/duel/types.js";

function buildCustomMap(): Map<string, CustomCardMetadata> {
  const registry = loadCustomSetCards();
  const map = new Map<string, CustomCardMetadata>();
  for (const entry of Object.values(registry.cards)) {
    map.set(entry.name.toLowerCase(), entry);
  }
  return map;
}

export function registerDuelSimulateRoute(app: Express): void {
  app.post(
    ["/api/duel/simulate", "/duel/simulate"],
    (req: Request, res: Response) => {
      const body = req.body as {
        p1Name?: string;
        p1Decklist?: string;
        p2Name?: string;
        p2Decklist?: string;
        format?: DuelFormat;
        seed?: string;
        tableTwist?: TableTwistId;
        monteCarloRuns?: number;
      };

      if (
        typeof body?.p1Decklist !== "string" ||
        typeof body?.p2Decklist !== "string"
      ) {
        return res
          .status(400)
          .json({ error: "Both p1Decklist and p2Decklist strings are required." });
      }

      const customMap = buildCustomMap();
      const p1 = parseClientDecklist(
        body.p1Name?.trim() || "Player 1",
        body.p1Decklist,
        customMap
      );
      const p2 = parseClientDecklist(
        body.p2Name?.trim() || "Player 2",
        body.p2Decklist,
        customMap
      );

      const format: DuelFormat =
        body.format === "Brawlternative" ? "Brawlternative" : "Commander";
      const tableTwist: TableTwistId = body.tableTwist ?? "none";

      if (typeof body.monteCarloRuns === "number" && body.monteCarloRuns > 1) {
        const summary = runMonteCarloSimulation(p1, p2, {
          format,
          baseSeed: body.seed,
          runs: body.monteCarloRuns,
          tableTwist,
        });
        return res.json({ monteCarlo: summary });
      }

      const simulation = simulateDuel(p1, p2, {
        format,
        seed: body.seed,
        tableTwist,
      });
      return res.json({ simulation });
    }
  );
}
