import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("privacy and affiliate disclosures", () => {
  it("registers static policy routes before dynamic routes and mounts the shared footer", () => {
    const app = read("client/src/App.tsx");
    const setRoute = app.indexOf("path={'/:setCode'}");
    expect(app).toContain(
      "const Privacy = lazyWithRetry(() => import('@/pages/Privacy'))"
    );
    expect(app).toContain(
      "const AffiliateDisclosure = lazyWithRetry(() => import('@/pages/AffiliateDisclosure'))"
    );
    expect(app.indexOf('path="/privacy"')).toBeGreaterThan(-1);
    expect(app.indexOf('path="/affiliate-disclosure"')).toBeGreaterThan(-1);
    expect(app.indexOf('path="/privacy"')).toBeLessThan(setRoute);
    expect(app.indexOf('path="/affiliate-disclosure"')).toBeLessThan(setRoute);
    expect(app).toContain("<SiteFooter />");
  });

  it("keeps the disclosure grounded in the current implementation", () => {
    const privacy = read("client/src/pages/Privacy.tsx");
    const affiliate = read("client/src/pages/AffiliateDisclosure.tsx");
    const footer = read("client/src/components/SiteFooter.tsx");

    expect(privacy).toContain(
      "Optional Umami analytics is loaded only when you opt in"
    );
    expect(privacy).toContain("Browser storage is not encrypted by this app");
    expect(privacy).toMatch(/Signing in does not by itself upload\s+the local workspace/);
    expect(privacy).toMatch(/No advertising or retargeting\s+pixel is configured/);
    expect(privacy).toContain("During a temporary public test");
    expect(affiliate).toContain("no affiliate tracking is active");
    expect(affiliate).toContain("buildTcgplayerMassEntryUrl");
    expect(affiliate).toContain("at no extra cost to you");
    expect(footer).toContain("buildTcgplayerMassEntryUrl");
    expect(footer).toContain("direct, untracked links");
    expect(footer).toContain("at no extra cost to you");
    expect(footer).toContain('href="/privacy"');
    expect(footer).toContain('href="/affiliate-disclosure"');
    expect(footer).toContain("created by Kris Aguero");
    expect(footer).toContain("Unofficial Fan Content");
  });

  it("routes the remaining purchase surfaces through affiliateLinks without auto-sending deck data", () => {
    const dailyMovers = read("client/src/pages/DailyMovers.tsx");
    const deckGallery = read("client/src/pages/DeckGalleryDetail.tsx");
    const arenaDuel = read("client/src/pages/ArenaDuelPage.tsx");

    expect(dailyMovers).toContain('buildTcgplayerCardSearchUrl(selectedCard.name, "daily-movers")');
    expect(deckGallery).toContain('buildTcgplayerMassEntryUrl("deck-gallery-upgrade")');
    expect(arenaDuel).toContain("buildTcgplayerMassEntryUrl('arena-duel-player-1')");
    expect(arenaDuel).toContain("buildTcgplayerMassEntryUrl('arena-duel-player-2')");
    expect(dailyMovers + deckGallery + arenaDuel).not.toMatch(/https:\/\/(?:www\.)?tcgplayer\.com/);
    expect(deckGallery).toContain("Nothing is sent to the retailer until you paste it there.");
    expect(arenaDuel).toContain("This decklist stays in this browser.");
  });

  it("includes the public Impact website-verification tag", () => {
    const html = read("client/index.html");
    expect(html).toContain('name="impact-site-verification"');
    expect(html).toContain('value="c9a4d04c-2d87-4b5b-a8dd-4f6996c19f2f"');
  });
});
