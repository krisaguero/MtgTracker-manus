import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ShelfMyBuilds from "./ShelfMyBuilds";

describe("My Builds shelf tab", () => {
  it("offers local import without bundling a private decklist into the page", () => {
    const html = renderToStaticMarkup(<ShelfMyBuilds />);
    expect(html).toContain("My Builds");
    expect(html).toContain("Choose private JSON");
    expect(html).toContain("Your local My Builds area is ready");
    expect(html).toContain("scripts on this site origin can read it");
    expect(html).not.toContain("Queen Marchesa");
    expect(html).not.toContain("Sol Ring");
  });
});
