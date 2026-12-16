import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('current-deck Supabase migration security contract', () => {
  const sql = readFileSync(resolve(process.cwd(), 'supabase/migrations/20261216_shelf_current_decks.sql'), 'utf8');
  it('does not depend on the unapplied historical public-decks migration', () => {
    expect(sql).not.toContain('20261214_public_decks_and_auth');
    expect(sql).toContain('auth.users');
  });
  it('forces owner-only RLS and explicit authenticated grants/policies', () => {
    expect(sql).toContain('enable row level security');
    expect(sql).toContain('force row level security');
    expect(sql).toContain('revoke all on table public.shelf_current_deck_profiles from public, anon');
    expect(sql).toContain('revoke all on table public.shelf_current_decks from public, anon');
    expect(sql).toContain('owner_id = auth.uid()');
    expect(sql).toContain('with check (owner_id = auth.uid())');
    expect(sql).toContain('with check (exists (select 1 from public.shelf_current_deck_profiles p where p.id = profile_id and p.owner_id = auth.uid()))');
  });
  it('limits the public API to the security-definer RPC and requires profile plus deck opt-in', () => {
    expect(sql).toContain('security definer');
    expect(sql).toContain('p.is_public = true');
    expect(sql).toContain('d.is_public = true and d.is_featured = true');
    expect(sql).toContain("revoke all on function public.get_public_current_deck_profile(uuid) from public, authenticated");
    expect(sql).toContain('grant execute on function public.get_public_current_deck_profile(uuid) to anon');
    expect(sql).not.toContain("'owner_id'");
    expect(sql).not.toContain('email');
  });
  it('exposes collection and precon aggregate counts only behind their explicit opt-in flags', () => {
    expect(sql).toContain('case when p.share_collection_stats then p.collection_total_copies else null end');
    expect(sql).toContain('case when p.share_collection_stats then p.collection_unique_names else null end');
    expect(sql).toContain('case when p.share_precon_achievements then p.precon_mardu_units else null end');
    expect(sql).toContain("default false");
    expect(sql).toContain("profile_card_image_url like 'https://cards.scryfall.io/%'");
    expect(sql).toContain("(profile_card_name is null) = (profile_card_image_url is null)");
  });
});
