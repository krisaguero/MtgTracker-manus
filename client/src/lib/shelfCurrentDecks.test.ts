import { describe, expect, it, vi } from 'vitest';
import { getSupabasePublicConfig, setSupabaseSyncOptIn, type SupabaseWorkspaceSession } from './supabaseWorkspaceSync';
import {
  SHELF_CURRENT_DECK_PUBLIC_RPC,
  SHELF_CURRENT_DECK_PROJECT_URL,
  loadPublicCurrentDeckProfile,
  validateShelfCurrentDeckInput,
} from './shelfCurrentDecks';

const config = { url: SHELF_CURRENT_DECK_PROJECT_URL, anonKey: 'anon-key' };
const storage = () => {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value), removeItem: (key: string) => values.delete(key) };
};
const session: SupabaseWorkspaceSession = { accessToken: 'access-token', refreshToken: 'refresh-token', expiresAt: Date.now() + 60_000, user: { id: '11111111-1111-4111-8111-111111111111' } };

describe('shelf current decks', () => {
  it('bounds and trims manually authored inputs without accepting oversized values', () => {
    expect(validateShelfCurrentDeckInput({ title: '  Atraxa  ', format: ' Commander ', commander: '  Atraxa, Praetors\' Voice ', decklistText: '1 Sol Ring', isFeatured: false, isPublic: false })).toEqual({ title: 'Atraxa', format: 'Commander', commander: "Atraxa, Praetors' Voice", decklistText: '1 Sol Ring', isFeatured: false, isPublic: false });
    expect(() => validateShelfCurrentDeckInput({ title: 'x'.repeat(161), format: 'Commander', decklistText: '', isFeatured: false, isPublic: false })).toThrow();
    expect(() => validateShelfCurrentDeckInput({ title: 'Deck', format: 'Commander', decklistText: 'x'.repeat(50_001), isFeatured: false, isPublic: false })).toThrow();
  });
  it('loads only the opaque UUID RPC result and sends the anon key, not an owner id or email', async () => {
    const localStorage = storage(); const sessionStorage = storage();
    setSupabaseSyncOptIn(true, { localStorage, sessionStorage });
    sessionStorage.setItem('mtg_tracker_supabase_workspace_session_v1', JSON.stringify(session));
    const fetcher = vi.fn<typeof fetch>(async (input, init) => {
      expect(String(input)).toBe(`${config.url}/rest/v1/rpc/${SHELF_CURRENT_DECK_PUBLIC_RPC}`);
      expect(JSON.parse(String(init?.body))).toEqual({ p_profile_id: '22222222-2222-4222-8222-222222222222' });
      expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${config.anonKey}`);
      return new Response(JSON.stringify([{ id: '22222222-2222-4222-8222-222222222222', display_name: 'Friendly Player', rpg_archetype: 'Mardu', collection_total_copies: null, collection_unique_names: null, precon_total_units: null, precon_mardu_units: null, precon_abzan_units: null, profile_card_name: null, profile_card_image_url: null, decks: [{ id: '33333333-3333-4333-8333-333333333333', title: 'Current Deck', format: 'Commander', commander: null, decklist_text: '1 Sol Ring' }] }]), { status: 200 });
    });
    const result = await loadPublicCurrentDeckProfile('22222222-2222-4222-8222-222222222222', config, { localStorage, sessionStorage, fetcher });
    expect(result.display_name).toBe('Friendly Player');
    expect(result.rpg_archetype).toBe('Mardu');
    expect(result).not.toHaveProperty('owner_id');
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it('rejects a non-approved Supabase project before any network request', async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(loadPublicCurrentDeckProfile('22222222-2222-4222-8222-222222222222', { ...config, url: 'https://other.supabase.co' }, { localStorage: storage(), sessionStorage: storage(), fetcher })).rejects.toThrow('approved Supabase project');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects public profile art URLs outside the Scryfall card-image host', async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response(JSON.stringify([{ id: '22222222-2222-4222-8222-222222222222', display_name: 'Friendly Player', rpg_archetype: 'Mardu', collection_total_copies: null, collection_unique_names: null, precon_total_units: null, precon_mardu_units: null, precon_abzan_units: null, profile_card_name: 'Legend', profile_card_image_url: 'https://evil.example/image.jpg', decks: [] }]), { status: 200 }));
    await expect(loadPublicCurrentDeckProfile('22222222-2222-4222-8222-222222222222', config, { localStorage: storage(), sessionStorage: storage(), fetcher })).rejects.toThrow('privacy validation');
  });
  it('keeps the shared config helper restricted to HTTPS or local development', () => {
    expect(getSupabasePublicConfig({ VITE_SUPABASE_URL: SHELF_CURRENT_DECK_PROJECT_URL, VITE_SUPABASE_ANON_KEY: 'anon' })).toEqual({ url: SHELF_CURRENT_DECK_PROJECT_URL, anonKey: 'anon' });
    expect(getSupabasePublicConfig({ VITE_SUPABASE_URL: 'http://example.com', VITE_SUPABASE_ANON_KEY: 'anon' })).toBeNull();
  });
});
