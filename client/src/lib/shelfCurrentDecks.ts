import {
  getAuthorizedSupabaseSession,
  getSupabasePublicConfig,
  type SupabasePublicConfig,
  type SupabaseSyncDependencies,
} from '@/lib/supabaseWorkspaceSync';
import { isNonNegativeInteger, isRpgArchetype, type RpgArchetype } from '@/lib/shelfRpgStats';

export const SHELF_CURRENT_DECK_PROJECT_URL = 'https://oahydekahatdhsxokomo.supabase.co';
export const SHELF_CURRENT_DECK_PROFILES_TABLE = 'shelf_current_deck_profiles';
export const SHELF_CURRENT_DECKS_TABLE = 'shelf_current_decks';
export const SHELF_CURRENT_DECK_PUBLIC_RPC = 'get_public_current_deck_profile';
export const MAX_PROFILE_NAME = 80;
export const MAX_DECK_TITLE = 160;
export const MAX_FORMAT = 80;
export const MAX_COMMANDER = 160;
export const MAX_DECKLIST = 50_000;
export const MAX_CURRENT_DECKS = 25;

export interface ShelfCurrentDeckProfile {
  id: string;
  display_name: string;
  is_public: boolean;
  rpg_archetype: RpgArchetype;
  share_collection_stats: boolean;
  collection_total_copies: number;
  collection_unique_names: number;
  share_precon_achievements: boolean;
  precon_total_units: number;
  precon_mardu_units: number;
  precon_abzan_units: number;
  profile_card_name: string | null;
  profile_card_image_url: string | null;
}
export interface ShelfCurrentDeck {
  id: string;
  profile_id: string;
  title: string;
  format: string;
  commander: string | null;
  decklist_text: string;
  is_featured: boolean;
  is_public: boolean;
}
export interface ShelfCurrentDeckInput {
  title: string;
  format: string;
  commander?: string;
  decklistText: string;
  isFeatured: boolean;
  isPublic: boolean;
}
export interface PublicCurrentDeck {
  id: string;
  title: string;
  format: string;
  commander: string | null;
  decklist_text: string;
}
export interface PublicCurrentDeckProfile {
  id: string;
  display_name: string;
  rpg_archetype: RpgArchetype;
  collection_total_copies: number | null;
  collection_unique_names: number | null;
  precon_total_units: number | null;
  precon_mardu_units: number | null;
  precon_abzan_units: number | null;
  profile_card_name: string | null;
  profile_card_image_url: string | null;
  decks: PublicCurrentDeck[];
}
export interface ShelfCurrentDeckDependencies extends SupabaseSyncDependencies {
  fetcher?: typeof fetch;
}

const defaultDependencies = (): ShelfCurrentDeckDependencies => ({
  localStorage: window.localStorage,
  sessionStorage: window.sessionStorage,
  fetcher: fetch,
  now: () => Date.now(),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}
function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function isScryfallArtUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'cards.scryfall.io';
  } catch { return false; }
}
function boundedString(value: unknown, max: number, required = true): value is string {
  return typeof value === 'string' && value.trim().length >= (required ? 1 : 0) && value.length <= max;
}
function onlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}
function errorMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload)) {
    for (const key of ['message', 'details', 'hint']) {
      if (typeof payload[key] === 'string' && payload[key].trim()) return payload[key].trim().slice(0, 240);
    }
  }
  return fallback;
}
async function json(response: Response): Promise<unknown> {
  try { return await response.json(); } catch { return null; }
}
function assertApprovedConfig(config: SupabasePublicConfig): void {
  if (config.url !== SHELF_CURRENT_DECK_PROJECT_URL) {
    throw new Error('Current decks are configured for the approved Supabase project only. No deck data was requested.');
  }
}
function validateConfig(config: SupabasePublicConfig | null): asserts config is SupabasePublicConfig {
  if (!config) throw new Error('Current decks are not configured.');
  assertApprovedConfig(config);
}
function validateInput(input: ShelfCurrentDeckInput): ShelfCurrentDeckInput {
  const title = input.title.trim();
  const format = input.format.trim();
  const commander = (input.commander ?? '').trim();
  const decklistText = input.decklistText;
  if (!boundedString(title, MAX_DECK_TITLE) || !boundedString(format, MAX_FORMAT)
    || !boundedString(decklistText, MAX_DECKLIST) || typeof input.isFeatured !== 'boolean' || typeof input.isPublic !== 'boolean'
    || (commander && !boundedString(commander, MAX_COMMANDER))) {
    throw new Error('Enter a valid title, format, and manually authored decklist within the allowed limits.');
  }
  return { title, format, commander, decklistText, isFeatured: input.isFeatured, isPublic: input.isPublic };
}
function validateProfile(value: unknown): value is ShelfCurrentDeckProfile {
  return isRecord(value) && onlyKeys(value, ['id', 'display_name', 'is_public', 'rpg_archetype', 'share_collection_stats', 'collection_total_copies', 'collection_unique_names', 'share_precon_achievements', 'precon_total_units', 'precon_mardu_units', 'precon_abzan_units', 'profile_card_name', 'profile_card_image_url']) && isUuid(value.id)
    && boundedString(value.display_name, MAX_PROFILE_NAME) && typeof value.is_public === 'boolean'
    && isRpgArchetype(value.rpg_archetype) && typeof value.share_collection_stats === 'boolean'
    && isNonNegativeInteger(value.collection_total_copies) && isNonNegativeInteger(value.collection_unique_names)
    && typeof value.share_precon_achievements === 'boolean' && isNonNegativeInteger(value.precon_total_units)
    && isNonNegativeInteger(value.precon_mardu_units) && isNonNegativeInteger(value.precon_abzan_units)
    && ((value.profile_card_name === null && value.profile_card_image_url === null) || (boundedString(value.profile_card_name, 160) && isScryfallArtUrl(value.profile_card_image_url)));
}
function validateDeck(value: unknown): value is ShelfCurrentDeck {
  return isRecord(value) && onlyKeys(value, ['id', 'profile_id', 'title', 'format', 'commander', 'decklist_text', 'is_featured', 'is_public'])
    && isUuid(value.id) && isUuid(value.profile_id) && boundedString(value.title, MAX_DECK_TITLE)
    && boundedString(value.format, MAX_FORMAT) && (value.commander === null || boundedString(value.commander, MAX_COMMANDER))
    && boundedString(value.decklist_text, MAX_DECKLIST) && typeof value.is_featured === 'boolean' && typeof value.is_public === 'boolean';
}
function validatePublic(value: unknown): value is PublicCurrentDeckProfile {
  if (!isRecord(value) || !onlyKeys(value, ['id', 'display_name', 'rpg_archetype', 'collection_total_copies', 'collection_unique_names', 'precon_total_units', 'precon_mardu_units', 'precon_abzan_units', 'profile_card_name', 'profile_card_image_url', 'decks']) || !isUuid(value.id)
    || !boundedString(value.display_name, MAX_PROFILE_NAME) || !isRpgArchetype(value.rpg_archetype)
    || !nullableCount(value.collection_total_copies) || !nullableCount(value.collection_unique_names)
    || !nullableCount(value.precon_total_units) || !nullableCount(value.precon_mardu_units) || !nullableCount(value.precon_abzan_units)
    || !((value.profile_card_name === null && value.profile_card_image_url === null) || (boundedString(value.profile_card_name, 160) && isScryfallArtUrl(value.profile_card_image_url)))
    || !Array.isArray(value.decks) || value.decks.length > MAX_CURRENT_DECKS) return false;
  return value.decks.every((deck) => isRecord(deck) && onlyKeys(deck, ['id', 'title', 'format', 'commander', 'decklist_text'])
    && isUuid(deck.id) && boundedString(deck.title, MAX_DECK_TITLE) && boundedString(deck.format, MAX_FORMAT)
    && (deck.commander === null || boundedString(deck.commander, MAX_COMMANDER)) && boundedString(deck.decklist_text, MAX_DECKLIST));
}
function headers(config: SupabasePublicConfig, token?: string): HeadersInit {
  return { apikey: config.anonKey, ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' };
}
async function request(url: string, init: RequestInit, fetcher: typeof fetch, fallback: string): Promise<unknown> {
  const response = await fetcher(url, init);
  const payload = await json(response);
  if (!response.ok) throw new Error(errorMessage(payload, fallback));
  return payload;
}
function nullableCount(value: unknown): boolean { return value === null || isNonNegativeInteger(value); }

async function authorized(config: SupabasePublicConfig, dependencies: ShelfCurrentDeckDependencies) {
  assertApprovedConfig(config);
  return getAuthorizedSupabaseSession(config, dependencies);
}
export function validateShelfCurrentDeckInput(input: ShelfCurrentDeckInput): ShelfCurrentDeckInput { return validateInput(input); }

export async function loadMyCurrentDecks(
  config: SupabasePublicConfig | null = getSupabasePublicConfig(),
  dependencies: ShelfCurrentDeckDependencies = defaultDependencies(),
): Promise<{ profile: ShelfCurrentDeckProfile; decks: ShelfCurrentDeck[] }> {
  validateConfig(config);
  const session = await authorized(config, dependencies);
  const fetcher = dependencies.fetcher || fetch;
  const profileFields = 'id,display_name,is_public,rpg_archetype,share_collection_stats,collection_total_copies,collection_unique_names,share_precon_achievements,precon_total_units,precon_mardu_units,precon_abzan_units,profile_card_name,profile_card_image_url';
  const profileRows = await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECK_PROFILES_TABLE}?select=${profileFields}&owner_id=eq.${encodeURIComponent(session.user.id)}&limit=1`, { headers: headers(config, session.accessToken) }, fetcher, 'Could not load your current-deck profile.');
  const profiles = Array.isArray(profileRows) ? profileRows : [];
  let profile: ShelfCurrentDeckProfile;
  if (profiles.length === 0) {
    const created = await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECK_PROFILES_TABLE}?select=${profileFields}`, { method: 'POST', headers: { ...headers(config, session.accessToken), Prefer: 'return=representation' }, body: JSON.stringify({ owner_id: session.user.id, display_name: 'My current decks', is_public: false }) }, fetcher, 'Could not create your private current-deck profile.');
    profile = Array.isArray(created) && validateProfile(created[0]) ? created[0] : (() => { throw new Error('The new current-deck profile did not pass validation.'); })();
  } else if (!validateProfile(profiles[0])) throw new Error('The current-deck profile did not pass validation.');
  else profile = profiles[0];
  const deckRows = await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECKS_TABLE}?select=id,profile_id,title,format,commander,decklist_text,is_featured,is_public&profile_id=eq.${encodeURIComponent(profile.id)}&order=created_at.asc&limit=${MAX_CURRENT_DECKS}`, { headers: headers(config, session.accessToken) }, fetcher, 'Could not load your current decks.');
  if (!Array.isArray(deckRows) || deckRows.some((row) => !validateDeck(row))) throw new Error('A private current deck did not pass validation.');
  return { profile, decks: deckRows as ShelfCurrentDeck[] };
}
export async function updateMyCurrentDeckProfile(input: { displayName: string; isPublic: boolean; archetype: RpgArchetype; shareCollectionStats: boolean; collectionTotalCopies: number; collectionUniqueNames: number; sharePreconAchievements: boolean; preconTotalUnits: number; preconMarduUnits: number; preconAbzanUnits: number; profileCardName: string | null; profileCardImageUrl: string | null }, config: SupabasePublicConfig | null = getSupabasePublicConfig(), dependencies: ShelfCurrentDeckDependencies = defaultDependencies()): Promise<ShelfCurrentDeckProfile> {
  validateConfig(config);
  if (!boundedString(input.displayName.trim(), MAX_PROFILE_NAME) || typeof input.isPublic !== 'boolean' || !isRpgArchetype(input.archetype)
    || typeof input.shareCollectionStats !== 'boolean' || !isNonNegativeInteger(input.collectionTotalCopies) || !isNonNegativeInteger(input.collectionUniqueNames)
    || typeof input.sharePreconAchievements !== 'boolean' || !isNonNegativeInteger(input.preconTotalUnits) || !isNonNegativeInteger(input.preconMarduUnits) || !isNonNegativeInteger(input.preconAbzanUnits)
    || !((input.profileCardName === null && input.profileCardImageUrl === null) || (boundedString(input.profileCardName, 160) && isScryfallArtUrl(input.profileCardImageUrl)))) throw new Error('Enter valid RPG profile, aggregate stats, and selected card art.');
  const session = await authorized(config, dependencies);
  const payload = await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECK_PROFILES_TABLE}?owner_id=eq.${encodeURIComponent(session.user.id)}&select=id,display_name,is_public,rpg_archetype,share_collection_stats,collection_total_copies,collection_unique_names,share_precon_achievements,precon_total_units,precon_mardu_units,precon_abzan_units,profile_card_name,profile_card_image_url`, { method: 'PATCH', headers: { ...headers(config, session.accessToken), Prefer: 'return=representation' }, body: JSON.stringify({ display_name: input.displayName.trim(), is_public: input.isPublic, rpg_archetype: input.archetype, share_collection_stats: input.shareCollectionStats, collection_total_copies: input.collectionTotalCopies, collection_unique_names: input.collectionUniqueNames, share_precon_achievements: input.sharePreconAchievements, precon_total_units: input.preconTotalUnits, precon_mardu_units: input.preconMarduUnits, precon_abzan_units: input.preconAbzanUnits, profile_card_name: input.profileCardName, profile_card_image_url: input.profileCardImageUrl }) }, dependencies.fetcher || fetch, 'Could not update your profile privacy.');
  if (!Array.isArray(payload) || !validateProfile(payload[0])) throw new Error('The updated profile did not pass validation.');
  return payload[0];
}
export async function createCurrentDeck(input: ShelfCurrentDeckInput, profileId: string, config: SupabasePublicConfig | null = getSupabasePublicConfig(), dependencies: ShelfCurrentDeckDependencies = defaultDependencies()): Promise<ShelfCurrentDeck> {
  validateConfig(config); const clean = validateInput(input); if (!isUuid(profileId)) throw new Error('Invalid current-deck profile.');
  const session = await authorized(config, dependencies);
  const payload = await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECKS_TABLE}`, { method: 'POST', headers: { ...headers(config, session.accessToken), Prefer: 'return=representation' }, body: JSON.stringify({ profile_id: profileId, title: clean.title, format: clean.format, commander: clean.commander || null, decklist_text: clean.decklistText, is_featured: clean.isFeatured, is_public: clean.isPublic }) }, dependencies.fetcher || fetch, 'Could not save this current deck.');
  if (!Array.isArray(payload) || !validateDeck(payload[0])) throw new Error('The saved current deck did not pass validation.'); return payload[0];
}
export async function updateCurrentDeck(id: string, input: ShelfCurrentDeckInput, config: SupabasePublicConfig | null = getSupabasePublicConfig(), dependencies: ShelfCurrentDeckDependencies = defaultDependencies()): Promise<ShelfCurrentDeck> {
  validateConfig(config); const clean = validateInput(input); if (!isUuid(id)) throw new Error('Invalid current deck.');
  const session = await authorized(config, dependencies);
  const payload = await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECKS_TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { ...headers(config, session.accessToken), Prefer: 'return=representation' }, body: JSON.stringify({ title: clean.title, format: clean.format, commander: clean.commander || null, decklist_text: clean.decklistText, is_featured: clean.isFeatured, is_public: clean.isPublic }) }, dependencies.fetcher || fetch, 'Could not update this current deck.');
  if (!Array.isArray(payload) || !validateDeck(payload[0])) throw new Error('The updated current deck did not pass validation.'); return payload[0];
}
export async function deleteCurrentDeck(id: string, config: SupabasePublicConfig | null = getSupabasePublicConfig(), dependencies: ShelfCurrentDeckDependencies = defaultDependencies()): Promise<void> {
  validateConfig(config); if (!isUuid(id)) throw new Error('Invalid current deck.'); const session = await authorized(config, dependencies);
  await request(`${config.url}/rest/v1/${SHELF_CURRENT_DECKS_TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: headers(config, session.accessToken) }, dependencies.fetcher || fetch, 'Could not delete this current deck.');
}
export async function loadPublicCurrentDeckProfile(publicId: string, config: SupabasePublicConfig | null = getSupabasePublicConfig(), dependencies: ShelfCurrentDeckDependencies = defaultDependencies()): Promise<PublicCurrentDeckProfile> {
  validateConfig(config); if (!isUuid(publicId)) throw new Error('That public profile link is invalid.');
  const payload = await request(`${config.url}/rest/v1/rpc/${SHELF_CURRENT_DECK_PUBLIC_RPC}`, { method: 'POST', headers: { ...headers(config, config.anonKey), Authorization: `Bearer ${config.anonKey}` }, body: JSON.stringify({ p_profile_id: publicId }) }, dependencies.fetcher || fetch, 'That public deck profile is unavailable.');
  const row = Array.isArray(payload) ? payload[0] : payload;
  if (!validatePublic(row)) throw new Error('The public profile did not pass privacy validation.');
  return row;
}
export { getSupabasePublicConfig };
