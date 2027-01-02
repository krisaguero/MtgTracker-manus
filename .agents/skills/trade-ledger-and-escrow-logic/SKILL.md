---
name: trade-ledger-and-escrow-logic
description: Design and review peer-to-peer MTG card trading features, proposal/counter-offer state machines, exact card edition/condition/finish matching, stale-price labeling, and public form abuse guards. Use whenever building or modifying trade pods, binders, trade ledgers, want/have matchers, or /contribute and /trade-pod flows.
---
# Trade Ledger and Escrow Logic

Keep peer-to-peer trading accurate, transparent, reversible, and resilient to stale data or accidental mismatches.

## When to Use

- Building or updating trade-matching tools, binders, wishlists, or trade ledgers
- Designing proposal, counter-offer, accept, cancel, or settle workflows
- Adding public submission or pod-trade forms that accept untrusted input

## Steps

1. Identify cards precisely by canonical fields (`scryfall_id` or `set_code` + `collector_number`, `finish`, `condition`, and `language`). Never match trades by card name alone when value depends on printing or foil status.
2. Attach a `price_source`, `currency`, `region`, and `as_of` timestamp to every displayed value. Mark values older than the freshness threshold as stale rather than presenting them as live prices.
3. Model trade lifecycle explicitly (`draft` -> `proposed` -> `countered` -> `accepted` -> `settled`, with `declined` and `cancelled` exits). Make accept/cancel/settle transitions atomic and idempotent so double-clicks cannot duplicate ledger entries.
4. Keep an append-only audit trail (who proposed what, when, and what changed in each counter-offer) while keeping personal addresses and off-platform contact details out of public views.
5. Protect public submission forms with honeypot fields, strict schema validation, length caps, and rate limiting or a `pending_review` moderation queue.
6. Write unit tests covering duplicate submissions, mismatched printings/conditions, stale price warnings, and unauthorized cross-user state transitions.

## Gotchas

- Do not assume both traders agree on condition grading; show condition labels prominently in summaries and confirmations.
- Never silently recalculate or mutate an accepted trade when market prices shift later; snapshot the agreed values at acceptance time.
- Treat any user-submitted external URL or note as untrusted text.
