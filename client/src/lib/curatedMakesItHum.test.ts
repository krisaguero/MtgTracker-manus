import { describe, expect, it } from "vitest";
import { curatedMakesItHumPicks } from "./curatedMakesItHum";

describe("curatedMakesItHumPicks", () => {
  it("only returns authored notes for the requested deck", () => {
    const data = { cards: [
      { name: "One", role: "Payoff Engine", decks: [
        { slug: "turtle", why: "A specific reason for Turtle." },
        { slug: "other", why: "A different deck's reason." },
      ] },
      { name: "Two", decks: [{ slug: "turtle", why: "Core synergy piece in the main decklist." }] },
      { name: "Three", decks: [{ slug: "turtle", why: "[Placeholder] Not yet populated." }] },
    ] };
    expect(curatedMakesItHumPicks(data, "turtle")).toEqual([
      { card: "One", role: "Payoff Engine", reason: "A specific reason for Turtle." },
    ]);
    expect(curatedMakesItHumPicks(data, "missing")).toEqual([]);
  });
  it("returns no picks when the source is empty", () => {
    expect(curatedMakesItHumPicks({}, "turtle")).toEqual([]);
  });
});
