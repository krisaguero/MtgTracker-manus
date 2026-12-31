# Repository maintenance guidance

## Living precon ledger

For any future MtgTracker repository sync or content update:

1. Fetch the latest `origin/main` before making changes.
2. Read Section 5 JSON from the public source Doc: https://docs.google.com/document/d/1jX8TNwe4An4ar5neXdHiw78DOhioGBAxeNlB_OP34c0/edit?usp=drivesdk
3. Compare the Doc's `lastUpdated` with `lastUpdated` in `client/public/data/precon-radar-ledger.json` on the fetched `main`. Use the Doc JSON only when its timestamp is newer; otherwise preserve the feed already on `main`.
4. Validate the Section 5 JSON fields (`lastUpdated`, `posture`, `rulesetVersion`, `budgetRules`, `mechanicsAndRules`, `victories`, and `trackedCards`) before syncing. Do not write changes back to the Doc or its Apps Script unless explicitly asked.
5. Keep the budget rules intact: $0 default daily spend, $15 maximum delivered budget, under $1 for Penny Watch, under $3 for Budget Upgrade, and Cheapest Nonfoil.

Use the existing scheduled/manual morning GitHub job for unattended repository updates, or perform the same source comparison manually when a repository sync or content update is requested. Do not add another schedule. The Apps Script source publisher does not have access to GitHub's built-in token; only the GitHub Actions job may use its narrowly scoped `GITHUB_TOKEN` to update `main`.

## Ownership and public display

The public owned-precon match display is authorized only as temporary test content. Treat the ownership mapping as private by default: before making this a permanent public feature, remove the matched ownership records from public pages or move them behind an appropriate account boundary. Clearly retain the temporary-test notice while this exception remains active. Use `MoxLedger` as the proposed byline for new public ledger surfaces. Do not silently alter unrelated bylines or author references.

Use plain, non-affiliate marketplace search links unless the owner supplies an affiliate ID or link; never invent affiliate attribution.

## @mtgtracker_zine_kit: Zine Flare Kit

- Use the opt-in tokens in `client/src/index.css`: plum background `--bg-plum` `#1A1423`, teal surface `--surface-teal` `#132428`, teal `--accent-teal` `#2EA6A6`, orange `--accent-orange` `#E26A45`, gold `--accent-gold` `#EAB537`, and cream text `--text-cream` `#F4ECD9`. Use cream on plum/teal for body copy; check contrast for smaller text and controls instead of relying on accent colors alone. Do not override existing light/dark theme tokens globally.
- Use Bricolage Grotesque 800 (`font-zine-display`) for headlines, Inter 400–600 (`font-zine-body`) for body copy, and Space Mono 700 (`font-zine-mono`) for labels and small metadata. Retain the system font fallbacks in the CSS and do not rely on remote fonts being available.
- Keep original transparent flare PNGs under `client/public/images/zine/`: fanned deck badge for deck/editorial callouts; tabletop coffee mug for casual table-talk sections; starburst spark sparingly on highlights; d20 die for loading states. Keep artwork clear of text, card art, controls, focus rings, and touch targets; preserve its aspect ratio and transparency. Decorative images use empty alt text; meaningful status stays in text.
- Animate the d20 gently only under `prefers-reduced-motion: no-preference`; leave it static for reduced-motion users. The accessible loading text must remain present independently of the image or animation.
- Use original, generic tabletop motifs only. Do not add Wizards of the Coast or Magic: The Gathering logos, mana symbols, card backs, official set symbols, proprietary card-frame layouts, character likenesses, or other trademarked/copyrighted game artwork to Zine Kit flares. Do not imply endorsement; keep fan-content notices in their established location.
