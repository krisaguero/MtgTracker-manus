import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BattleBoxPublicRelease from "./BattleBoxPublicRelease";

const DOWNLOAD_COPY =
  "Want fast, balanced 15-minute Magic games without cracking binders or guessing power levels? Download this free 2-page teaser (available in both a high-contrast dark device version and an ink-saving printable) featuring one ready-to-shuffle Core 40 duel pair (Ardenvale Celebration vs. Sweettooth & Vermin), a 30-second mulligan cheat sheet, and engine card previews across all five Eldraine archetypes.";

const POLICY_NOTICE =
  "Unofficial Fan Content permitted under the Wizards of the Coast Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC. Free download for personal, kitchen-table use only — not for resale.";

const ARTIST_CREDITS = [
  "Hopeful Vigil — Art: Jake Murray",
  "Icewrought Sentry — Art: Brian Valeza",
  "Warehouse Tabby — Art: Steve Prescott",
  "Twisted Sewer-Witch — Art: Scott Murphy",
  "Hearth Elemental — Art: Nicholas Gregory",
  "Tough Cookie — Art: Milivoj Ćeran",
];

describe("public Battle Box release", () => {
  it("renders the WOE free sample links and approved visible credits and notice", () => {
    const html = renderToStaticMarkup(<BattleBoxPublicRelease />);
    const text = html
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();

    expect(text).toContain(
      "Grab the Free Wilds of Eldraine Quick-Reference Battle Box Sheet (2-Page PDF)"
    );
    expect(text).toContain(DOWNLOAD_COPY);
    expect(html).toContain(
      'href="https://drive.google.com/file/d/1QC8uRWq4XS3zzU62G7ZyQeAWdgJ0qfXr/view?usp=drivesdk"'
    );
    expect(html).toContain(
      'href="https://drive.google.com/file/d/1o5rpKDtEJh1XlXeyVYKFPfLmVyZRdzIj/view?usp=drivesdk"'
    );
    expect(text).toContain("Download Dark Device Edition (PDF)");
    expect(text).toContain("Download Ink-Saving Printable (PDF)");
    for (const credit of ARTIST_CREDITS) expect(text).toContain(credit);
    expect(text).toContain(POLICY_NOTICE);
  });

  it("renders every staged entry as coming soon without empty or paid links", () => {
    const html = renderToStaticMarkup(<BattleBoxPublicRelease />);
    const text = html
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ");

    expect(text).toContain(
      "Wilds of Eldraine Battle Box — 12-Page Storybook Edition"
    );
    expect(text).toContain("Aether & Foundry (KLD/AER Energy & Vehicles Box)");
    expect(text).toContain("Golden City Battle Box (RIX 5-Deck System)");
    expect(text.match(/Coming Soon/g)).toHaveLength(3);
    expect(text).toContain("Edition page count pending public release");
    expect(text).toContain(
      "Free 2-Page Quick-Reference Sample (PDF) — pending public release"
    );
    expect(html).not.toMatch(/href=""/i);
    expect(html).not.toMatch(/href="[^\"]*gumroad/i);
    expect(html).not.toMatch(/href="[^\"]*(kld|rix)/i);
  });
});
