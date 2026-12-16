import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PreconUpgradeLedger } from "./PreconUpgradeLedger";
import {
  budgetTierForPrice,
  isPreconRadarLedger,
  type PreconRadarLedger,
} from "@/lib/preconRadarLedger";
import { buildTcgplayerCardSearchUrl } from "@/lib/affiliateLinks";

afterEach(() => vi.unstubAllEnvs());

const sampleLedger: PreconRadarLedger = {
  lastUpdated: "2026-12-16T08:41:00-07:00",
  posture: "Upgrade selectively",
  rulesetVersion: "CFP-2026.4",
  budgetRules: {
    defaultDailySpend: 0,
    maxDeliveredBudget: 15,
    pennyWatchCeiling: 1,
    budgetUpgradeCeiling: 3,
    preferredFinish: "Cheapest Nonfoil",
  },
  mechanicsAndRules: [{
    id: "flow",
    name: "Flow",
    type: "New Mechanic",
    status: "Unconfirmed Distributor Leak",
    rulesText: "Discard this card: Draw a card.",
    impactedPrecons: ["Arcane Wizardry (C17)"],
  }],
  victories: [{
    date: "2026-12-16",
    type: "Budget Discovery Victory",
    title: "Penny watch validation",
    description: "Example dated evidence.",
  }],
  trackedCards: [{
    cardName: "Bedrock Tortoise",
    collectorNumber: "LCI #176",
    finish: "nonfoil",
    targetPrecons: ["Abzan Armor (TDC)"],
    firstSeenDate: "2026-12-12",
    reportsMentioned: 7,
    firstPrice: 0.77,
    latestPrice: 0.66,
    status: "Buy for play",
    notes: "Example source note.",
  }],
};

describe("Precon upgrade ledger", () => {
  it("applies the budget bands as strict under-$1 and under-$3 ceilings", () => {
    expect(budgetTierForPrice(0.99, sampleLedger.budgetRules).label).toBe("Penny Watch");
    expect(budgetTierForPrice(1, sampleLedger.budgetRules).label).toBe("Budget Upgrade");
    expect(budgetTierForPrice(2.99, sampleLedger.budgetRules).label).toBe("Budget Upgrade");
    expect(budgetTierForPrice(3, sampleLedger.budgetRules).label).toBe("Above upgrade ceiling");
    expect(budgetTierForPrice(15.01, sampleLedger.budgetRules).label).toBe("Over delivered cap");
    expect(budgetTierForPrice(3, sampleLedger.budgetRules).detail).toContain("check delivery");
  });

  it("validates the required Section 5 fields", () => {
    expect(isPreconRadarLedger(sampleLedger)).toBe(true);
    expect(isPreconRadarLedger({ lastUpdated: "2026-12-16" })).toBe(false);
    expect(isPreconRadarLedger({ ...sampleLedger, lastUpdated: "invalid" })).toBe(false);
    expect(isPreconRadarLedger({ ...sampleLedger, trackedCards: [{ cardName: "Incomplete" }] })).toBe(false);
    expect(isPreconRadarLedger({ ...sampleLedger, mechanicsAndRules: [null] })).toBe(false);
    expect(isPreconRadarLedger(null)).toBe(false);
  });

  it("validates the committed public ledger feed", () => {
    const feed: unknown = JSON.parse(readFileSync("client/public/data/precon-radar-ledger.json", "utf8"));
    expect(isPreconRadarLedger(feed)).toBe(true);
  });

  it("renders the temporary ownership disclosure, MoxLedger byline, and all data groups", () => {
    vi.stubEnv("VITE_TCGPLAYER_AFFILIATE_BASE", "");
    const html = renderToStaticMarkup(createElement(PreconUpgradeLedger, { initialData: sampleLedger }));
    expect(html).toContain("Temporary public test");
    expect(html).toContain("owned-precon matches are visible");
    expect(html).toContain("MoxLedger");
    expect(html).toContain("Penny Watch");
    expect(html).toContain("Mechanics &amp; rules");
    expect(html).toContain("Flow");
    expect(html).toContain("Penny watch validation");
    expect(html).toContain("Tracked precon cards (1)");
    expect(html).toContain("Abzan Armor");
    expect(html).toContain("Shop on TCGplayer");
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('rel="sponsored noopener noreferrer"');
  });

  it("uses the configured Impact affiliate wrapper and route-tagged TCGplayer deep link", () => {
    const link = buildTcgplayerCardSearchUrl("Doran, Besieged by Time", "precon-ledger", {
      VITE_TCGPLAYER_AFFILIATE_BASE: "https://acme.svj.io/c/1416144/674249/8882?u={url}",
    });
    const redirect = new URL(link.href);
    const target = new URL(redirect.searchParams.get("u") ?? "");
    expect(link.isTracked).toBe(true);
    expect(redirect.hostname).toBe("acme.svj.io");
    expect(target.origin).toBe("https://www.tcgplayer.com");
    expect(target.searchParams.get("q")).toBe("Doran, Besieged by Time");
    expect(target.searchParams.get("utm_campaign")).toBe("precon-ledger");
  });
});
