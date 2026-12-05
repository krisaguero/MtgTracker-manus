# MTG Tracker project notes

These notes describe project conventions for future feature prompts. They are repository guidance only; they do not replace product, format, or source verification.

## Protect existing work

- Treat `main` as append-only project history. Before editing, fetch the current remote branch and inspect recent commits.
- Preserve Gemini-derived research, article drafts, market observations, and source caveats unless a prompt explicitly requests a revision.
- Keep official precons, editorial proposals, Battle Box lists, Brawlternative lists, Campaign Box records, Deckbox archives, inventory, prices, and predictions in their existing separate data layers.
- Never convert a proposed card name into a confirmed printing, owned card, price observation, legality claim, or prediction without evidence.
- Prefer small presentation/data fixes over broad rewrites when a prompt identifies a broken image, route, or label.

## Card and article imagery

- A feature article's cover image should represent the article's named anchor. For the Invisible Woman article, the cover is `Invisible Woman`; `High Alert` is an upgrade spotlight, not the cover.
- `JournalReading.tsx` owns feature-level article cover metadata. `CardSpotlightGallery` owns the article's supporting card rows and may resolve fresh Scryfall image/price data at runtime.
- Use exact card-name Scryfall lookups and preserve fallback behavior. An image match identifies a representative current reference; it does not certify the user's printing, ownership, or inventory.
- For a card image that is missing or wrong, check the chain in order: article feature metadata, `journalCardImage`, `cardReference`, runtime Scryfall lookup, and the rendered `img` URL. Do not fix a wrong image by changing the article's card list unless the editorial anchor itself is wrong.
- Prefer `art_crop` for horizontal feature banners and normal card images for card-frame contexts. Keep `alt` text tied to the actual card shown.

## 2026 Retro Battle Box layout recipe

The 2026 Retro Battle Box is the reference visual system for themed Battle Box entries:

1. Page shell: `min-h-screen bg-background text-foreground`, centered wide container, compact top navigation, and hard-edged borders.
2. Hero: `border-2 border-border bg-card`, mono uppercase eyebrow, strong title, concise editorial summary, and a small stat/phase strip below.
3. Deck grid: responsive cards with `border-2 border-border bg-card`; avoid rounded cards and drop shadows for this surface.
4. Card artwork: a horizontal `aspect-video` artwork panel with a color-gradient fallback, full-bleed representative art, dark gradient overlay, deck number/archetype badges, color markers, era/subtitle, and a linked deck title.
5. Deck body: short summary first, explicit representative-art disclaimer, nonland/land or phase-count bar, then flagship cards and a full-list disclosure control.
6. Detail links: use the established Battle Box path helpers and preserve separate visual deck-gallery or archive links.
7. Data labels: clearly distinguish official/confirmed data from editorial or provisional architecture. Keep proposed Commander bridges out of the 60-card inventory queue unless explicitly requested.

The Star Trek Zero-Cut page uses the same anatomy with its own 40 -> 60 -> 100 phase model. Its deck identity, flagship card names, and deck-gallery records remain Star Trek-specific.

## Validation before publishing

- Run `pnpm exec prettier --write` on changed TypeScript/JSON-adjacent files, `git diff --check`, `pnpm run check`, focused Vitest coverage, and `pnpm run build` when feasible.
- Check representative routes in a browser: `/battle-box`, `/battle-box/star-trek-zero-cut`, `/blog/invisible-woman-build-the-wall`, and at least one detail/deck-gallery route.
- Verify image URLs and alt text, but do not treat a successful image fetch as proof of a specific physical printing.
- Review `git diff` for accidental changes to Gemini content and unrelated market/article records before committing.
- Publish to GitHub `main`, then verify the linked production Vercel deployment is built from the pushed commit.
