import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseDeckReferences,
  priceForCard,
  pruneDatedSnapshots,
} from "./daily-market-movers.mjs";

describe("daily market mover ingestion", () => {
  it("parses generated JSON-style Commander deck records with trailing metadata", () => {
    const source = `
      {
        "name": "Avenge",
        "set_code": "msc",
        "number": "11",
        "count": 1,
        "uuid": "example"
      }
    `;

    expect(parseDeckReferences(source)).toEqual([
      {
        name: "Avenge",
        setCode: "msc",
        number: "11",
        count: 1,
        origin: "Commander decklist",
      },
    ]);
  });

  it("accepts the current foil-only MTGJSON retail shape as a fallback quote", () => {
    expect(
      priceForCard({
        paper: {
          tcgplayer: { retail: { foil: { "2026-10-19": 4.25 } } },
          cardkingdom: { retail: { foil: { "2026-10-19": 5.1 } } },
        },
      })
    ).toMatchObject({
      marketUsd: 4.25,
      tcgplayerMarketUsd: 4.25,
      cardKingdomUsd: 5.1,
    });
  });
});

describe("daily market archive retention", () => {
  it("removes only dated files older than the 30-day window", async () => {
    const directory = await mkdtemp(join(tmpdir(), "mtg-daily-archive-"));
    try {
      for (const name of [
        "2026-11-23.json",
        "2026-11-24.json",
        "2026-12-22.json",
        "2026-12-23.json",
        "notes.json",
      ]) {
        await writeFile(join(directory, name), "{}\n", "utf8");
      }

      await expect(
        pruneDatedSnapshots(directory, "2026-12-23")
      ).resolves.toEqual(["2026-11-23.json"]);
      await expect(readdir(directory)).resolves.toEqual([
        "2026-11-24.json",
        "2026-12-22.json",
        "2026-12-23.json",
        "notes.json",
      ]);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it("rejects invalid retention dates", async () => {
    await expect(pruneDatedSnapshots(tmpdir(), "2026-02-30")).rejects.toThrow(
      "Invalid archive retention date"
    );
  });
});
