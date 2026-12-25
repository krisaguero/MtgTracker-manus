import { describe, expect, it } from "vitest";
import { shopCatalog } from "./shopCatalog";

describe("public shop catalog", () => {
  it("keeps the WOE Storybook edition coming soon and exposes only the two free samples", () => {
    const product = shopCatalog.find(
      item => item.slug === "wilds-of-eldraine-battle-box-12pg"
    );

    expect(product).toMatchObject({
      setCode: "WOE",
      title: "Wilds of Eldraine Battle Box — 12-Page Storybook Edition",
      tagline:
        "Balanced 40→60 Kitchen-Table / Battle Box — Game-Night Ready (5 Decks + Chaos Pack)",
      tier: "digital-pdf",
      status: "coming_soon",
      gumroadUrl: "",
      freeSampleLabel: "Download Free 2-Page Quick-Reference Sample (PDF)",
      freeSampleDeviceUrl:
        "https://drive.google.com/file/d/1QC8uRWq4XS3zzU62G7ZyQeAWdgJ0qfXr/view?usp=drivesdk",
      freeSamplePrintableUrl:
        "https://drive.google.com/file/d/1o5rpKDtEJh1XlXeyVYKFPfLmVyZRdzIj/view?usp=drivesdk",
      pages: 12,
    });
    expect(product?.decks).toHaveLength(5);
  });

  it("stages KLD-AER and RIX as coming soon without public or paid links", () => {
    const staged = shopCatalog.filter(item =>
      ["kld-aer-aether-and-foundry", "rix-golden-city-battle-box"].includes(
        item.slug
      )
    );

    expect(staged).toHaveLength(2);
    for (const product of staged) {
      expect(product.status).toBe("coming_soon");
      expect(product.pages).toBeNull();
      expect(product.gumroadUrl).toBe("");
      expect(product.freeSampleDeviceUrl).toBe("");
      expect(product.freeSamplePrintableUrl).toBe("");
      expect(product.featuredMatchup).toBeTruthy();
    }
  });
});
