import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ZinePageLoader } from "./ZinePageLoader";

const css = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

describe("ZinePageLoader", () => {
  it("keeps a readable status when the decorative d20 cannot load or animate", () => {
    const html = renderToStaticMarkup(<ZinePageLoader />);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Loading page…");
    expect(html).toContain('alt=""');
    expect(html).toContain('/images/zine/flare-loading-d20-die-192.webp');
    expect(html).toContain('prefers-reduced-motion: reduce');
    expect(html).toContain('/images/zine/flare-loading-d20-die-static-192.webp');
  });

  it("only applies the d20 animation when reduced motion is not requested", () => {
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{\s*\.zine-d20-loader\s*\{\s*animation:\s*zine-d20-rock/);
    expect(css.match(/\.zine-d20-loader\s*\{/g)).toHaveLength(1);
  });

  it("keeps the six Zine palette tokens and font stacks available", () => {
    for (const [token, value] of Object.entries({
      "--bg-plum": "#1A1423",
      "--surface-teal": "#132428",
      "--accent-teal": "#2EA6A6",
      "--accent-orange": "#E26A45",
      "--accent-gold": "#EAB537",
      "--text-cream": "#F4ECD9",
    })) {
      expect(css).toContain(`${token}: ${value};`);
    }
    expect(css).toContain('"Bricolage Grotesque", sans-serif');
    expect(css).toContain('"Inter", sans-serif');
    expect(css).toContain('"Space Mono", monospace');
  });
});
