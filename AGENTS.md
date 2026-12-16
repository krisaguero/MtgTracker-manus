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
