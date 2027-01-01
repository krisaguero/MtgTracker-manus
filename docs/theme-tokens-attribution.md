# DeckTune Theme Tokens & Attribution

Source: DeckTune Unified Theme Tokens, WCAG Verification & Artist Attribution.

## Obsidian (dark / doom & heavy-metal gig poster)

| Token | Value | Notes |
| --- | --- | --- |
| `--dt-bg` | `#0B0B0D` | Base background |
| `--dt-surface` | `#141418` | Card and panel surface |
| `--dt-ink` | `#F1EBDD` | 16.54:1 on `--dt-bg` (AAA) |
| `--dt-ink-muted` | `#BDB4A3` | 8.94:1 on `--dt-surface` (AAA) |
| `--dt-accent-red-text` | `#F06A60` | 6.49:1 on dark (AA) |
| `--dt-accent-red-cta` | `#A8241C` | Primary CTA fill. 6.02:1 with `#F1EBDD` text (AA) |
| `--dt-accent-teal` | `#38C9BC` | 9.60:1 on `--dt-bg` (AAA) |
| `--dt-stamp-gold` | `#EAB537` | 10.45:1 with `#0B0B0D` ink (AAA) |
| `--dt-shadow-hard` | `4px 4px 0 #D9352B` | Hard offset shadow on `.bg-card.border-2` panels |

## Zine (light / airy indie record-shop risograph)

| Token | Value | Notes |
| --- | --- | --- |
| `--dt-bg` | `#F2ECE0` | Base background |
| `--dt-surface` | `#FAF6EC` | Card and panel surface |
| `--dt-ink` | `#111111` | 16.05:1 on `--dt-bg` (AAA) |
| `--dt-ink-muted` | `#3D3933` | 9.75:1 on `--dt-bg` (AAA) |
| `--dt-accent-cobalt` | `#0E4F8C` | 7.10:1 (AAA) |
| `--dt-accent-teal-text` | `#0E6B60` | 5.42:1 (AA) |
| `--dt-accent-coral-cta` | `#B5331E` | Secondary and destructive fill. 5.16:1 with `#F2ECE0` text (AA) |
| `--dt-stamp-gold` | `#F4C542` | 11.61:1 with `#111111` ink (AAA) |
| `--dt-shadow-hard` | `4px 4px 0 #111111` | Hard offset shadow on `.bg-card.border-2` panels |

## CTA and shadow usage

- Zine primary CTAs use `--dt-accent-cobalt` (`#0E4F8C`) with `#FAF6EC` text. Secondary and destructive actions use `--dt-accent-coral-cta` (`#B5331E`).
- Obsidian `.bg-primary` CTAs are overridden to `--dt-accent-red-cta` (`#A8241C`) with `--dt-ink` text. `--dt-accent-red-text` (`#F06A60`) stays for text, borders, and focus rings.
- Both themes draw a hard offset shadow from `--dt-shadow-hard` on two-pixel bordered card panels (`.bg-card.border-2`).

## Theme toggle, icons, manifest, and easter eggs

- Toggle tooltips: "Crank to 11" (obsidian) and "Matinee Mix" (zine). The toggle shows the active theme emblem and swaps its accent border.
- `html.dark` is removed whenever `data-decktune-theme="zine"` is active. `data-decktune-theme` drives the token set and the `.bg-primary` CTA override.
- Theme-color meta content: `#F2ECE0` (zine) and `#0B0B0D` (obsidian).
- Favicons swap per theme with `data-decktune-favicon`: `/brand/favicon-decktune-obsidian-dark-easter-egg.jpg` and `/brand/favicon-decktune-zine-light-easter-egg.jpg`.
- PNG icons: `/icons/favicon-32x32.png` (light media), `/icons/favicon-32x32-obsidian.png` (dark media), `/icons/apple-touch-icon.png` (180×180), `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-192-obsidian.png`, and `/icons/icon-512-obsidian.png`. Root copies live at `/apple-touch-icon.png` and `/favicon-32x32.png`.
- Manifest: `client/index.html` has no static manifest link. `DeckTuneThemeContext` adds one `data-decktune-manifest` link and points it at `/manifest.webmanifest` (zine, `#F2ECE0`) or `/manifest-dark.webmanifest` (obsidian, `#0B0B0D`). Both list 192 and 512 PNG icons with `any` and `any maskable` purposes.
- Default social image: `/og/og-default-1200x630.jpg` (1200×630), used for the default `og:image` and `twitter:image`.
- 404 sprite swaps per theme: `/images/decktune/sprite-404-empty-hand-obsidian-dark.jpg` and `/images/decktune/sprite-404-empty-hand-zine-light.jpg`. The `/404` route and unknown routes render the same `NotFound` page with this sprite.

## Aspect ratio and framing rules

- `/blog` index cards and article hero banners use `4:3` width-full frames with no fixed pixel height.
- Magic character thumbnails use Scryfall `art_crop` with `object-cover` and `object-position: 50% 20%`.
- Full Magic card scans inside articles, decklists, and drawers use `63:88` with `object-contain`.
- Page heroes are 16:9 with no baked-in text. Real HTML `<h1>` and subtitle sit on the open left half. Mobile uses `object-right` plus a left-to-right contrast scrim.

## Visual Direction & Print Inspiration

All custom illustrations and icons on DeckTune are original fan-made artwork inspired by the color palettes, screenprint textures, and poster-art traditions of two iconic Magic: The Gathering Secret Lair worlds (unofficial; not affiliated with or endorsed by Wizards of the Coast or any listed artist):

- **Obsidian Mode (Dark / Doom & Heavy-Metal Gig Poster):** Palette and raw inked gig-poster energy inspired by Secret Lair: Party Hard, Shred Harder — concert-poster artists Rafal Wechterowicz (Too Many Skulls), Scott Buoncristiano, Illustranesia, and Vance Kelly — and Secret Lair x Iron Maiden: Album Art.
- **Zine Mode (Light / Airy Indie Record-Shop Poster):** Flat risograph spot colors and playful "group-hug" screenprint direction inspired by Secret Lair x KEXP: You Are Not Alone — artists Bráulio Amado, Jesse LeDoux, Max Loeffler, Bene Rohlmann, and Jay Ryan.
- **Dual-Theme Flip Concept:** Inspired by the reversible, two-sides-of-one-card spirit of From Cute to Brute and Raining Cats and Dogs.

All Magic: The Gathering card scans and original card art remain the property of Wizards of the Coast and their respective Scryfall-credited artists.
