import { describe, expect, it } from "vitest";
import {
  buildPublicShareUrl,
  buildSocialShareTargets,
  PUBLIC_SITE_ORIGIN,
} from "./socialShare";

describe("public social share links", () => {
  it("builds canonical public deck and card URLs without query strings or hashes", () => {
    expect(
      buildPublicShareUrl(
        "/deck-gallery/precon-swerve-part-2-breya-warp-drive-superiority?status=owned#deck-workbench"
      )
    ).toBe(
      `${PUBLIC_SITE_ORIGIN}/deck-gallery/precon-swerve-part-2-breya-warp-drive-superiority`
    );
    expect(buildPublicShareUrl("/card/Sol%20Ring?printing=old#prices")).toBe(
      `${PUBLIC_SITE_ORIGIN}/card/Sol%20Ring`
    );
    expect(
      buildPublicShareUrl("/battle-box/azorius-control?tab=details#deck-list")
    ).toBe(`${PUBLIC_SITE_ORIGIN}/battle-box/azorius-control`);
  });

  it.each([
    "/deck-gallery/precon-swerve-part-9-private-list",
    "/deck-gallery/precon-swerve-part-10-private-list?from=share#list",
    "/deck-gallery/Precon-Swerve-Part-10",
    "/deck-gallery/%70recon-swerve-part-9-private-list",
    "/battle-box/precon-swerve-part-9-private-list",
    "/battle-box/precon-swerve-part-10-private-list?from=share#list",
    "/battle-box/%70recon-swerve-part-9-private-list",
  ])("never creates a share URL for private Part 9–10 route %s", path => {
    expect(buildPublicShareUrl(path)).toBeNull();
    expect(buildSocialShareTargets(path)).toBeNull();
  });

  it.each([
    "https://example.com/card/Sol-Ring",
    "//example.com/card/Sol-Ring",
    "/shelf?account=private",
    "/private-deck-brewery/my-deck",
    "/deck-gallery/../shelf",
    "/battle-box/deckbox/private-deck",
  ])("rejects non-public, external, or non-canonical route %s", path => {
    expect(buildPublicShareUrl(path)).toBeNull();
  });

  it("includes only a generic prompt and the canonical URL in share text", () => {
    const targets = buildSocialShareTargets(
      "/deck-gallery/example?owned=37&price=99#inventory"
    );
    expect(targets).not.toBeNull();
    expect(targets?.url).toBe(`${PUBLIC_SITE_ORIGIN}/deck-gallery/example`);
    expect(targets?.message).toBe("View this page on MTG Tracker");
    expect(decodeURIComponent(targets?.x ?? "")).not.toMatch(
      /owned|price|inventory|37|99/
    );
    expect(decodeURIComponent(targets?.whatsapp ?? "")).not.toMatch(
      /owned|price|inventory|37|99/
    );
    expect(decodeURIComponent(targets?.facebook ?? "")).toContain(
      `${PUBLIC_SITE_ORIGIN}/deck-gallery/example`
    );
  });
});
