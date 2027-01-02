---
name: supabase-rls-and-migration-guard
description: Enforce safe Supabase schema migrations, Row-Level Security (RLS) policies, idempotent sync writes, and pgTAP test coverage. Use whenever adding, reviewing, or modifying database migrations, auth-scoped account sync, private collections, trade ledgers, or supabase/tests files.
---
# Supabase RLS and Migration Guard

Keep multi-user account sync, private collections, and trade records isolated, reversible, and tested before merging.

## When to Use

- Adding or editing SQL files under `supabase/migrations/` or `supabase/tests/`
- Building account sync, private snapshots, wishlists, or pod trade ledgers
- Reviewing a Draft or PR that touches auth-scoped tables, RPCs, or storage buckets

## Steps

1. Write forward-only, idempotent migrations (`if not exists` where appropriate, explicit constraints, defaults, and foreign keys with intentional `on delete` behavior).
2. Enable Row-Level Security (`alter table ... enable row level security;`) on every new user-owned or private table in the same migration that creates it.
3. Define explicit `select`, `insert`, `update`, and `delete` policies tied to `auth.uid()` (or verified membership joins for shared trade pods). Avoid broad `using (true)` rules on private data.
4. Keep write operations safe for retries and multi-device sync: use deterministic primary/unique keys, `updated_at` timestamps, and version or revision checks so stale devices do not silently overwrite newer data.
5. Add or update `pgTAP` tests under `supabase/tests/` covering at least: owner can read/write own rows, another authenticated user is blocked, and anonymous callers are rejected.
6. Run unit/type/build checks normally and clearly flag any `pgTAP` tests that still need a local Postgres or Supabase CLI run before closing the task.

## Gotchas

- Do not assume `pnpm test` executes SQL `pgTAP` files; always state explicitly whether `pgTAP` was run against a real Postgres instance.
- Never place service-role keys in client code or commit real user records in seed files.
- Prefer explicit column lists and `security invoker` functions unless `security definer` is strictly required and pins `search_path`.
