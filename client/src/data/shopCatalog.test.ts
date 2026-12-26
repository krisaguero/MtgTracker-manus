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

  it("keeps full editions coming soon and pairs verified sample links with artist credits", () => {
    const expected = [
      ["theros-block-battle-box", "1hkIeWt5BarHl6pbFW9BGCD5U7PsXbyf4", "1TbGbAPEljkrcthInbjZ9MXy4ZVHkVVrH"],
      ["mirage-masques-battle-box", "1xvVLn6RIkGSphn4r7B5R_8yQFIlsupqo", "1nGhzbTKDHKMNBnkRN3OeWV00nSSAbl5t"],
      ["kld-aer-aether-and-foundry", "1wmoorX6RXaP9PkdrkZdzoimQlpQuKInK", "1s-Kg2VK8b8p6rzJxocEq10pldxTe390C"],
      ["magic-origins-ori-battle-box", "1EoxvfNVos01r628v40XPpPMgKcNdWT7X", "14JcV9HsHM6yKIzA-xsMerqxBcVwd8HpJ"],
    ];
    for (const [slug, deviceId, printId] of expected) {
      const product = shopCatalog.find(item => item.slug === slug);
      expect(product).toBeDefined();
      if (!product) throw new Error(`Missing catalog entry: ${slug}`);
      expect(product.status).toBe("coming_soon");
      expect(product.pages).toBeNull();
      expect(product.gumroadUrl).toBe("");
      expect(product.freeSampleDeviceUrl).toContain(deviceId);
      expect(product.freeSamplePrintableUrl).toContain(printId);
      expect(product.artistCredits?.length).toBeGreaterThan(0);
      expect(product.featuredMatchup).toBeTruthy();
    }
    const ori = shopCatalog.find(item => item.slug === "magic-origins-ori-battle-box");
    expect(ori?.title).toBe("Magic Origins (ORI) — Vanilla Starter Battle Box");
    expect(ori?.format).toBe("5 × 40 Core + 20-card modular upgrades (40→60)");
    expect(ori?.decks).toHaveLength(5);
    expect(ori?.artistCredits).toEqual([
      "Topan Freeblade — Johannes Voss",
      "Aspiring Aeronaut — Willian Murai",
      "Nantuko Husk — Carl Critchlow",
      "Ghirapur Gearcrafter — Victor Adame Minguez",
      "Shaman of the Pack — Dan Murayama Scott",
      "Leaf Gilder — Quinton Hoover",
    ]);
    const rix = shopCatalog.find(item => item.slug === "rix-golden-city-battle-box");
    expect(rix?.status).toBe("coming_soon");
    expect(rix?.freeSampleDeviceUrl).toBe("");
    expect(rix?.freeSamplePrintableUrl).toBe("");
    expect(shopCatalog.every(item => item.gumroadUrl === "")).toBe(true);
  });
});
