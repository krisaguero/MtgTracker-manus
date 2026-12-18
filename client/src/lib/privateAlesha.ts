import {
  getAuthorizedPrivateBrewerySession,
  PRIVATE_BREWERY_DECK_TABLE,
  PRIVATE_BREWERY_PROJECT_URL,
  type DeckboxSourceRecord,
  type PrivateBreweryDependencies,
} from '@/lib/privateDeckBrewery';
import type { SupabasePublicConfig } from '@/lib/supabaseWorkspaceSync';

export const PRIVATE_ALESHA_SOURCE_ID = '1566332';
export const PRIVATE_ALESHA_VARIANTS_TABLE = 'mtg_private_alesha_variants';

export const PRIVATE_ALESHA_VARIANT_DEFINITIONS = [
  { slug: 'recursive-etb-toolbox', title: 'Recursive ETB Toolbox', prompt: 'Can small bodies become repeatable answers and setup?' },
  { slug: 'tokens-sacrifice', title: 'Tokens and Sacrifice Value', prompt: 'Can every spare body become another token, drain, or ping?' },
  { slug: 'counter-chaos', title: 'Counter Chaos', prompt: 'Can counters do something clever before a reset scrubs everyone’s work?' },
  { slug: 'goblin-parade-combat', title: 'The Goblin Parade: Go-Wide Combat', prompt: 'How many bodies can a declared attack turn into a noisy board?' },
  { slug: 'discard-graveyard', title: 'Discard, Self-Mill, and Graveyard Chaos', prompt: 'Can the discard pile become a switching yard instead of a junk drawer?' },
] as const;

export type PrivateAleshaVariantSlug = typeof PRIVATE_ALESHA_VARIANT_DEFINITIONS[number]['slug'];

type AleshaCard = { name: string; quantity: number };
export type PrivateAleshaVariant = {
  schemaVersion: 1;
  sourceDeckboxId: typeof PRIVATE_ALESHA_SOURCE_ID;
  slug: PrivateAleshaVariantSlug;
  title: string;
  style: string;
  thesis: string;
  caution: string;
  commanderName: 'Alesha, Who Smiles at Death';
  colorIdentity: 'BRW';
  swaps: Array<{ cut: string; add: string; reason: string; cardUrl: string }>;
  legality: {
    commanderLegal: true;
    withinColorIdentity: true;
    addedCreaturesPowerTwoOrLess: true;
    nonbasicSingleton: true;
    totalCards: 100;
    checkedAt: string;
  };
  decklist: { commander: AleshaCard; main: AleshaCard[] };
};

export type PrivateAleshaConnectorSnapshot = {
  sourceRecord: DeckboxSourceRecord | null;
  variants: PrivateAleshaVariant[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isCard(value: unknown): value is AleshaCard {
  return isRecord(value)
    && typeof value.name === 'string'
    && value.name.trim().length > 0
    && Number.isSafeInteger(value.quantity)
    && Number(value.quantity) > 0;
}

export function validatePrivateAleshaVariant(value: unknown, expectedSlug?: string): value is PrivateAleshaVariant {
  if (!isRecord(value)) return false;
  const knownSlug = PRIVATE_ALESHA_VARIANT_DEFINITIONS.some((definition) => definition.slug === value.slug);
  if (value.schemaVersion !== 1 || value.sourceDeckboxId !== PRIVATE_ALESHA_SOURCE_ID || !knownSlug
    || (expectedSlug && value.slug !== expectedSlug)
    || typeof value.title !== 'string' || !value.title.trim() || typeof value.style !== 'string' || !value.style.trim()
    || typeof value.thesis !== 'string' || !value.thesis.trim() || typeof value.caution !== 'string' || !value.caution.trim()
    || value.commanderName !== 'Alesha, Who Smiles at Death' || value.colorIdentity !== 'BRW'
    || !Array.isArray(value.swaps) || value.swaps.length !== 5
    || !isRecord(value.legality) || !isRecord(value.decklist)) return false;

  const commander = value.decklist.commander;
  const main = value.decklist.main;
  if (!isCard(commander) || commander.name !== value.commanderName || commander.quantity !== 1
    || !Array.isArray(main) || main.length === 0 || !main.every(isCard)) return false;
  const normalizeName = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  const names = main.map((card) => normalizeName(card.name));
  if (new Set(names).size !== names.length) return false;
  const basicLands = new Set(['plains', 'island', 'swamp', 'mountain', 'forest']);
  if (main.some((card) => card.quantity > 1 && !basicLands.has(card.name.toLocaleLowerCase()))) return false;
  const cardTotal = commander.quantity + main.reduce((sum, card) => sum + card.quantity, 0);
  if (cardTotal !== 100) return false;
  if (!value.swaps.every((swap) => isRecord(swap)
    && typeof swap.cut === 'string' && swap.cut.length > 0
    && typeof swap.add === 'string' && swap.add.length > 0
    && typeof swap.reason === 'string' && swap.reason.length > 0
    && typeof swap.cardUrl === 'string' && /^https:\/\/scryfall\.com\//.test(swap.cardUrl))) return false;
  const cuts = value.swaps.map((swap) => normalizeName(String((swap as Record<string, unknown>).cut)));
  const adds = value.swaps.map((swap) => normalizeName(String((swap as Record<string, unknown>).add)));
  if (new Set(cuts).size !== cuts.length || new Set(adds).size !== adds.length
    || value.swaps.some((swap, index) => cuts[index] === adds[index])
    || adds.some((name) => !names.includes(name))
    || cuts.some((name) => names.includes(name))) return false;
  const legality = value.legality;
  return legality.commanderLegal === true
    && legality.withinColorIdentity === true
    && legality.addedCreaturesPowerTwoOrLess === true
    && legality.nonbasicSingleton === true
    && legality.totalCards === 100
    && typeof legality.checkedAt === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(legality.checkedAt);
}

function isSourceRecord(value: unknown): value is DeckboxSourceRecord {
  if (!isRecord(value) || (typeof value.id !== 'string' && typeof value.id !== 'number')
    || String(value.id) !== PRIVATE_ALESHA_SOURCE_ID || typeof value.name !== 'string'
    || !Array.isArray(value.main) || !Array.isArray(value.sideboard)) return false;
  return [...value.main, ...value.sideboard].every((card) => isCard(card));
}

function privateHeaders(config: SupabasePublicConfig, accessToken: string) {
  return {
    apikey: config.anonKey,
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/json',
  };
}

async function readRows(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error('The private Alesha connector could not be read. Try signing in again.');
  try {
    return await response.json();
  } catch {
    throw new Error('Supabase returned an invalid private Alesha response. No rows were displayed.');
  }
}

export async function loadPrivateAleshaConnector(
  config: SupabasePublicConfig,
  dependencies: PrivateBreweryDependencies = {
    sessionStorage: window.sessionStorage,
    fetcher: fetch,
    now: () => Date.now(),
    crypto: globalThis.crypto,
  },
): Promise<PrivateAleshaConnectorSnapshot> {
  if (config.url !== PRIVATE_BREWERY_PROJECT_URL) {
    throw new Error('The Alesha connector is configured for a different Supabase project. No private data was requested.');
  }
  const session = await getAuthorizedPrivateBrewerySession(config, dependencies);
  const fetcher = dependencies.fetcher || fetch;
  const headers = privateHeaders(config, session.accessToken);
  const owner = `owner_id=eq.${encodeURIComponent(session.user.id)}`;
  const sourceUrl = `${config.url}/rest/v1/${PRIVATE_BREWERY_DECK_TABLE}?select=deckbox_id,source_record&${owner}&deckbox_id=eq.${PRIVATE_ALESHA_SOURCE_ID}&limit=1`;
  const variantsUrl = `${config.url}/rest/v1/${PRIVATE_ALESHA_VARIANTS_TABLE}?select=variant_key,payload&${owner}&source_deckbox_id=eq.${PRIVATE_ALESHA_SOURCE_ID}&order=variant_key.asc&limit=5`;
  const [sourceResponse, variantsResponse] = await Promise.all([
    fetcher(sourceUrl, { headers, cache: 'no-store' }),
    fetcher(variantsUrl, { headers, cache: 'no-store' }),
  ]);
  const [sourceRows, variantRows] = await Promise.all([readRows(sourceResponse), readRows(variantsResponse)]);
  if (!Array.isArray(sourceRows) || sourceRows.length > 1 || !Array.isArray(variantRows)
    || variantRows.length !== PRIVATE_ALESHA_VARIANT_DEFINITIONS.length) {
    throw new Error('Supabase returned an invalid private Alesha connector shape. No rows were displayed.');
  }
  let sourceRecord: DeckboxSourceRecord | null = null;
  if (sourceRows.length === 1) {
    const row = sourceRows[0];
    if (!isRecord(row) || row.deckbox_id !== PRIVATE_ALESHA_SOURCE_ID || !isSourceRecord(row.source_record)) {
      throw new Error('The original private source row did not pass validation. No rows were displayed.');
    }
    sourceRecord = row.source_record;
  }
  const seen = new Set<string>();
  const variants: PrivateAleshaVariant[] = variantRows.map((row) => {
    if (!isRecord(row) || typeof row.variant_key !== 'string'
      || !validatePrivateAleshaVariant(row.payload, row.variant_key)) {
      throw new Error('A private Alesha variant did not pass validation. No variants were displayed.');
    }
    if (seen.has(row.variant_key)) throw new Error('Supabase returned duplicate private Alesha variants. No variants were displayed.');
    seen.add(row.variant_key);
    return row.payload;
  });
  if (PRIVATE_ALESHA_VARIANT_DEFINITIONS.some((definition) => !seen.has(definition.slug))) {
    throw new Error('The private Alesha connector is missing a reviewed variant. No variants were displayed.');
  }
  const order = new Map(PRIVATE_ALESHA_VARIANT_DEFINITIONS.map((definition, index) => [definition.slug, index]));
  variants.sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));
  return { sourceRecord, variants };
}
