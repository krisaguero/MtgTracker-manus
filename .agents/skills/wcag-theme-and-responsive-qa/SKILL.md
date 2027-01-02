---
name: wcag-theme-and-responsive-qa
description: Enforce dual-theme WCAG contrast, light/dark token isolation, image aspect/crop framing, mobile navigation usability, and catch-all 404 routing checks. Use whenever editing CSS tokens, Tailwind classes, theme toggles, hero or card imagery, navigation bars, page skeletons, or router fallback routes.
---
# WCAG Theme and Responsive QA

Keep light and dark themes readable, crisp, and leak-free across desktop and mobile screens.

## When to Use

- Editing color tokens, buttons, badges, links, or theme toggles (such as Obsidian/Zine)
- Adding or changing hero banners, blog covers, avatars, or card art crops
- Updating navigation headers, mobile bottom tabs, loading skeletons, or catch-all 404 routes

## Steps

1. Verify text and button foreground/background pairs meet at least WCAG AA (`4.5:1` for normal text, `3:1` for large text and UI boundaries) in **both** light and dark themes.
2. Check for dark-mode leaks: confirm no hard-coded dark classes (`html.dark` overrides, opaque white/black surfaces, or unreadable placeholders) bleed onto light-theme pages when toggling themes.
3. Verify image framing and ratios:
   - Keep `16:9` heroes, `4:3` reversible covers, and `63:88` full-card frames consistent across viewports.
   - Use subject-safe cropping (for example `object-[50%_20%]` on art crops) so character heads stay in frame.
4. Check mobile responsiveness (around `375px` width): no horizontal overflow, readable tap targets, accessible focus outlines, and clean sticky/bottom navigation spacing.
5. Test unknown routes for both single-segment (`/does-not-exist`) and multi-segment (`/a/b/c`) paths to confirm catch-all 404 behavior matches intent and does not collide unexpectedly with dynamic params like `/:setCode`.
6. Check `theme-color` meta tag, favicon, and single active web manifest link after toggling themes.

## Gotchas

- Always verify the **lower** contrast edge cases (muted text, colored links, subtle badges, hover states), not just primary body copy.
- Respect `prefers-reduced-motion` when adding animated loaders or hover effects.
- Do not swap out existing theme tokens globally just to fix one component; adjust the specific token or utility class minimally.
