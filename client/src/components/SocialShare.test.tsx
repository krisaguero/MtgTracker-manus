import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SocialShare } from "./SocialShare";

const markup = (path: string) =>
  renderToStaticMarkup(<SocialShare path={path} title="Sol Ring" />);

describe("SocialShare", () => {
  it("renders keyboard-sized explicit social composer links and a copy control", () => {
    const html = markup("/card/Sol%20Ring?printing=private#price");
    expect(html).toContain('aria-label="Share Sol Ring"');
    expect(html).toContain('aria-label="Share this page on Facebook"');
    expect(html).toContain('aria-label="Share this page on X"');
    expect(html).toContain('aria-label="Share this page on WhatsApp"');
    expect(html).toContain("Copy link");
    expect(html.match(/min-h-11/g)?.length).toBeGreaterThanOrEqual(4);
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
    expect(html).toContain(
      "mtg-tracker-manus-current.vercel.app%2Fcard%2FSol%2520Ring"
    );
    expect(html).not.toContain("printing=private");
    expect(html).not.toContain("#price");
    expect(html).toContain("View%20this%20page%20on%20MTG%20Tracker");
  });

  it("renders nothing when the route is private or outside the public allowlist", () => {
    expect(markup("/deck-gallery/precon-swerve-part-9-private-list")).toBe("");
    expect(markup("/shelf?deck=private")).toBe("");
  });
});
