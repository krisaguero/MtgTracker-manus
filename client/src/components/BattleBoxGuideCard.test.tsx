import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Router } from "wouter";
import { BattleBoxGuideCard } from "./BattleBoxGuideCard";

describe("BattleBoxGuideCard", () => {
  it.each(["visual", "list"] as const)("keeps browsing, buying, evidence, and engine reasoning consistent in %s view", (view) => {
    const html = renderToStaticMarkup(
      <Router ssrPath="/battle-box/example">
        <BattleBoxGuideCard
          card={{ name: "Ghalta, Primal Hunger", quantity: 2, sourceKey: "0-1" }}
          view={view}
          humPick={{ card: "Ghalta, Primal Hunger", reason: "A deck-specific reason." }}
        />
      </Router>
    );
    expect(html).toContain('data-source-row="0-1"');
    expect(html).toContain('href="/card/Ghalta%2C%20Primal%20Hunger"');
    expect(html).toContain('aria-label="View Ghalta, Primal Hunger in MTG Tracker"');
    expect(html).toContain("View Card");
    expect(html).toContain("A deck-specific reason.");
    expect(html).toContain("Purchase links are in the deck detail below.");
    expect(html).not.toContain("Scryfall search");
    expect(html).not.toContain("Rules evidence");
    expect(html).not.toContain('aria-label="Buy Ghalta, Primal Hunger on TCGplayer"');
    expect(html.includes("Zoom image of Ghalta, Primal Hunger")).toBe(view === "visual");
  });
});
