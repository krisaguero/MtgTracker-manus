import { describe, expect, it } from "vitest";
import {
  buildPublicSeoRoutes,
  renderPublicSeoHtml,
  type PublicSeoRoute,
} from "../../../scripts/generate-public-share-seo";

const routeFor = (routes: PublicSeoRoute[], path: string) =>
  routes.find((route) => route.path === path);

describe("crawler-readable metadata for public share routes", () => {
  it("generates public deck and card pages while excluding private Swerve Parts 9–10", () => {
    const overlongCardName = "A".repeat(201);
    const routes = buildPublicSeoRoutes({
      galleryEntries: [
        {
          id: "public-deck",
          title: "Public Deck",
          main: [{ name: "Public Card" }, { name: overlongCardName }],
        },
        {
          id: "precon-swerve-part-9-private-list",
          title: "Private Swerve Part Nine",
          main: [{ name: "Private Part Nine Only Card" }],
        },
        {
          id: "precon-swerve-part-10-private-list",
          title: "Private Swerve Part Ten",
          main: [{ name: "Private Part Ten Only Card" }],
        },
      ],
      swerveEntries: [
        {
          id: "precon-swerve-part-2-public-list",
          title: "Precon Swerve Part 2",
          main: [{ name: "Breya, Etherium Shaper" }],
        },
        {
          id: "precon-swerve-part-10-private-list",
          title: "Private Swerve Part 10",
          main: [{ name: "Private Source Card" }],
        },
      ],
      battleBoxDecks: [
        {
          id: "shared-battle-box",
          name: "Shared Battle Box",
          groups: [{ cards: [{ name: "Battle Box Card" }] }],
        },
        {
          id: "email550-mono-green-beanstalk-cascade",
          name: "Mono-Green Beanstalk Cascade",
        },
        {
          id: "email550-izzet-pirate-wizard-monarch",
          name: "Izzet Pirate-Wizard Cascade & Monarch",
        },
      ],
      cardReferences: {
        "Sol Ring": { card_faces: [{ name: "Sol Ring" }] },
      },
    });

    expect(routeFor(routes, "/deck-gallery/public-deck")?.title).toContain(
      "Public Deck",
    );
    expect(
      routeFor(routes, "/deck-gallery/precon-swerve-part-2-public-list"),
    ).toBeDefined();
    expect(routeFor(routes, "/battle-box/shared-battle-box")?.title).toContain(
      "Shared Battle Box",
    );
    expect(
      routeFor(routes, "/battle-box/email550-mono-green-beanstalk-cascade"),
    ).toBeDefined();
    expect(
      routeFor(routes, "/battle-box/email550-izzet-pirate-wizard-monarch"),
    ).toBeDefined();
    expect(routeFor(routes, "/card/Public%20Card")).toBeDefined();
    expect(
      routeFor(routes, `/card/${encodeURIComponent(overlongCardName)}`),
    ).toBeUndefined();
    expect(routeFor(routes, "/card/Breya%2C%20Etherium%20Shaper")).toBeDefined();
    expect(routeFor(routes, "/card/Private%20Part%20Nine%20Only%20Card")).toBeUndefined();
    expect(routeFor(routes, "/card/Private%20Part%20Ten%20Only%20Card")).toBeUndefined();
    expect(routeFor(routes, "/card/Private%20Source%20Card")).toBeUndefined();
    expect(routes.some((route) => /private/i.test(route.title))).toBe(false);
    expect(routes.some((route) => /part-(?:9|10)/i.test(route.path))).toBe(
      false,
    );
  });

  it("renders unique crawler-readable canonical and Open Graph metadata", () => {
    const template = `<!doctype html><html><head><title>old</title><!-- BLOG_SEO_START -->old metadata<!-- BLOG_SEO_END --></head><body><div id="root"></div></body></html>`;
    const route: PublicSeoRoute = {
      path: "/card/Up%20the%20Beanstalk",
      title: "Up the Beanstalk | MTG Tracker Card Profile",
      description:
        "Card profile for Up the Beanstalk, with rules text and public deck connections on MTG Tracker.",
    };
    const html = renderPublicSeoHtml(template, route);

    expect(html).toContain(`<title>${route.title}</title>`);
    expect(html).toContain(
      '<link rel="canonical" href="https://mtg-tracker-manus-current.vercel.app/card/Up%20the%20Beanstalk" />',
    );
    expect(html).toContain('<meta property="og:title"');
    expect(html).toContain('<meta property="og:description"');
    expect(html).toContain('<meta property="og:url"');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(html).not.toContain("MTG Tracker Blog");
    expect(html).not.toContain("old metadata");
  });

  it("escapes untrusted title and description content in metadata", () => {
    const template = `<!doctype html><html><head><title>old</title><!-- BLOG_SEO_START -->old metadata<!-- BLOG_SEO_END --></head><body></body></html>`;
    const route: PublicSeoRoute = {
      path: "/card/Example%20Card",
      title: `Example <script>alert("x")</script> | MTG Tracker`,
      description: "A public card's rules & deck uses.",
    };

    const html = renderPublicSeoHtml(template, route);

    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(html).toContain("A public card&#39;s rules &amp; deck uses.");
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain('content="A public card\'s rules & deck uses."');
  });
});
