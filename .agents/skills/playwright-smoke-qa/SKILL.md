---
name: playwright-smoke-qa
description: Runs reliable, non-flaky Playwright smoke checks for web routes, theme swaps, and Vercel preview URLs using user-facing locators and web-first assertions.
---

# Playwright Smoke QA

- Prefer role/label/text locators over brittle CSS selectors.
- Never use waitForTimeout; use web-first assertions (toBeVisible, toHaveAttribute).
- Cover core DeckTune smoke paths:
  1. / and /blog: hero renders, zero baked-in text issues, 4:3 cards, no head cropping on character art_crop.
  2. Theme toggle ("Crank to 11" ↔ "Matinee Mix"): data-theme, html.dark, favicon, theme-color, and manifest swap cleanly.
  3. /contribute & /brews: form validation, pending_review, no @/email leaks in public JSON, filters, Deal 7, ?ref= share links.
  4. /404: light/dark Easter-egg sprites render without clipping.
- Report exact routes tested and any visual issues found.
