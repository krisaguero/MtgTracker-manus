import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ShelfMyBuilds from "./ShelfMyBuilds";

describe("My Builds shelf tab", () => {
  it("offers local import without bundling a private decklist into the page", () => {
    const html = renderToStaticMarkup(<ShelfMyBuilds />);
    expect(html).toContain("My Builds");
    expect(html).toContain("Merge private JSON");
    expect(html).toContain("Your local My Builds area is ready");
    expect(html).toContain("Stable of Commanders");
    expect(html).toContain("Add commander");
    expect(html).toContain("Import recent commanders from browser backup");
    expect(html).toContain("scripts on this site origin can read it");
    expect(html).not.toContain("Queen Marchesa");
    expect(html).not.toContain("Sol Ring");
  });
});
