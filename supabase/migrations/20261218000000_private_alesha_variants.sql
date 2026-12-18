-- Private AI-assisted Alesha variants are stored separately from the imported
-- Deckbox source row. Browser clients can read only their own approved account's
-- variants; writes are reserved for trusted administrative import tooling.
create table if not exists public.mtg_private_alesha_variants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  source_deckbox_id text not null check (source_deckbox_id = '1566332'),
  variant_key text not null check (variant_key in (
    'recursive-etb-toolbox',
    'tokens-sacrifice',
    'counter-chaos',
    'goblin-parade-combat',
    'discard-graveyard'
  )),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object'
    and payload ->> 'schemaVersion' = '1'
    and payload ->> 'sourceDeckboxId' = source_deckbox_id
    and payload ->> 'slug' = variant_key
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, source_deckbox_id, variant_key)
);

create index if not exists mtg_private_alesha_variants_owner_source_idx
  on public.mtg_private_alesha_variants (owner_id, source_deckbox_id, variant_key);

alter table public.mtg_private_alesha_variants enable row level security;
alter table public.mtg_private_alesha_variants force row level security;

revoke all on table public.mtg_private_alesha_variants from anon, public, authenticated;
grant select on table public.mtg_private_alesha_variants to authenticated;

drop policy if exists "approved owner reads private Alesha variants" on public.mtg_private_alesha_variants;
create policy "approved owner reads private Alesha variants"
  on public.mtg_private_alesha_variants
  for select to authenticated
  using (
    auth.uid() = owner_id
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'krisaguero@gmail.com'
  );
