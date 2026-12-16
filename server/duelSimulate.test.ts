import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { loadCustomSetCards } from "./_core/duelParse";
import {
  parseClientDecklist,
  type CustomCardMetadata,
} from "../client/src/lib/duel/deckParser";
import {
  runMonteCarloSimulation,
  simulateDuel,
} from "../client/src/lib/duel/simulatorEngine";
import { buildFallbackNarration } from "../client/src/lib/duel/storyNarrator";
import type { NarratorPersona } from "../client/src/lib/duel/types";

const VAULT_DIR = path.resolve(
  process.cwd(),
  "client",
  "public",
  "decklists",
  "sidekick-vault"
);

function getCustomMap(): Map<string, CustomCardMetadata> {
  const registry = loadCustomSetCards();
  const map = new Map<string, CustomCardMetadata>();
  for (const entry of Object.values(registry.cards)) {
    map.set(entry.name.toLowerCase(), entry);
  }
  return map;
}

describe("AI Arena Auto-Battler & Story Narrator", () => {
  it("produces deterministic results for identical seeds", () => {
    const customMap = getCustomMap();
    const p1Text = fs.readFileSync(
      path.join(VAULT_DIR, "borg-cube-master-orzhov.txt"),
      "utf-8"
    );
    const p2Text = fs.readFileSync(
      path.join(VAULT_DIR, "starfleet-command-phase2-azorius.txt"),
      "utf-8"
    );

    const p1 = parseClientDecklist("Borg Cube Master", p1Text, customMap);
    const p2 = parseClientDecklist("Starfleet Command", p2Text, customMap);

    const runA = simulateDuel(p1, p2, {
      format: "Commander",
      seed: "deterministic-42",
      tableTwist: "orbital-supremacy",
    });
    const runB = simulateDuel(p1, p2, {
      format: "Commander",
      seed: "deterministic-42",
      tableTwist: "orbital-supremacy",
    });

    expect(runA).toEqual(runB);
    expect(runA.p1.initial_life).toBe(40);
    expect(runA.p2.initial_life).toBe(40);
    expect(runA.combat_log.length).toBeGreaterThan(0);
    expect(p1.customSetCount).toBeGreaterThan(0);
    expect(p2.customSetCount).toBeGreaterThan(0);
  });

  it("supports Brawlternative 25-life mode and 100x Monte Carlo simulation", () => {
    const customMap = getCustomMap();
    const p1Text = fs.readFileSync(
      path.join(VAULT_DIR, "star-wars-jedi-rebel-bant.txt"),
      "utf-8"
    );
    const p2Text = fs.readFileSync(
      path.join(VAULT_DIR, "star-wars-sith-empire-grixis.txt"),
      "utf-8"
    );

    const p1 = parseClientDecklist("Jedi Rebel Alliance", p1Text, customMap);
    const p2 = parseClientDecklist("Sith Empire", p2Text, customMap);

    const single = simulateDuel(p1, p2, {
      format: "Brawlternative",
      seed: "brawl-101",
      tableTwist: "bounty-of-the-wilds",
    });
    expect(single.p1.initial_life).toBe(25);
    expect(single.p2.initial_life).toBe(25);

    const mc = runMonteCarloSimulation(p1, p2, {
      format: "Brawlternative",
      baseSeed: "mc-test",
      runs: 100,
    });
    expect(mc.runs).toBe(100);
    expect(mc.p1_wins + mc.p2_wins + mc.draws).toBe(100);
    expect(mc.average_turns).toBeGreaterThan(0);
  });

  it("generates fallback battle narration across all 4 narrator personas", () => {
    const customMap = getCustomMap();
    const p1Text = fs.readFileSync(
      path.join(VAULT_DIR, "star-wars-bounty-syndicate-jund.txt"),
      "utf-8"
    );
    const p2Text = fs.readFileSync(
      path.join(VAULT_DIR, "star-wars-separatist-walkers-mardu.txt"),
      "utf-8"
    );

    const p1 = parseClientDecklist("Bounty Syndicate", p1Text, customMap);
    const p2 = parseClientDecklist("Separatist Walkers", p2Text, customMap);
    const sim = simulateDuel(p1, p2, { seed: "narrate-seed" });

    const personas: NarratorPersona[] = [
      "90s Fantasy Novel",
      "Esports Shoutcaster",
      "Dark Phyrexian Chronicler",
      "Starfleet Tactical Log",
    ];

    for (const persona of personas) {
      const narration = buildFallbackNarration(sim, persona);
      expect(narration.persona).toBe(persona);
      expect(narration.turns.length).toBe(sim.combat_log.length);
      expect(narration.headline.length).toBeGreaterThan(10);
    }
  });
});
