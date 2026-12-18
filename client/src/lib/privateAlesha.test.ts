import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  loadPrivateAleshaConnector,
  PRIVATE_ALESHA_SOURCE_ID,
  PRIVATE_ALESHA_VARIANTS_TABLE,
  PRIVATE_ALESHA_VARIANT_DEFINITIONS,
  validatePrivateAleshaVariant,
} from './privateAlesha';
import { PRIVATE_BREWERY_DECK_TABLE, PRIVATE_BREWERY_EMAIL, PRIVATE_BREWERY_PROJECT_URL, type PrivateBreweryDependencies } from './privateDeckBrewery';
import { SUPABASE_SYNC_SESSION_KEY, type SupabasePublicConfig, type SupabaseWorkspaceSession } from './supabaseWorkspaceSync';

const config: SupabasePublicConfig = { url: PRIVATE_BREWERY_PROJECT_URL, anonKey: 'publishable-test-key' };
const ownerId = 'approved-owner-uuid';
const sourceRecord = { id: Number(PRIVATE_ALESHA_SOURCE_ID), name: 'Alesha source record', main: [], sideboard: [] };

type VariantSlug = typeof PRIVATE_ALESHA_VARIANT_DEFINITIONS[number]['slug'];

function makeVariant(slug: VariantSlug) {
  const additions = Array.from({ length: 5 }, (_, index) => `Added ${slug} ${index + 1}`);
  return {
    schemaVersion: 1,
    sourceDeckboxId: PRIVATE_ALESHA_SOURCE_ID,
    slug,
    title: `Reviewed ${slug}`,
    style: 'Test style',
    thesis: 'A testable theme.',
    caution: 'A test caution.',
    commanderName: 'Alesha, Who Smiles at Death',
    colorIdentity: 'BRW',
    swaps: additions.map((add, index) => ({
      cut: `Cut ${slug} ${index + 1}`,
      add,
      reason: 'A focused test swap.',
      cardUrl: `https://scryfall.com/search?q=${encodeURIComponent(add)}`,
    })),
    legality: {
      commanderLegal: true,
      withinColorIdentity: true,
      addedCreaturesPowerTwoOrLess: true,
      nonbasicSingleton: true,
      totalCards: 100,
      checkedAt: '2026-12-17',
    },
    decklist: {
      commander: { name: 'Alesha, Who Smiles at Death', quantity: 1 },
      main: [
        { name: 'Plains', quantity: 94 },
        ...additions.map((name) => ({ name, quantity: 1 })),
      ],
    },
  };
}

function makeRows() {
  return PRIVATE_ALESHA_VARIANT_DEFINITIONS.map(({ slug }) => ({ variant_key: slug, payload: makeVariant(slug) }));
}

function makeStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

function installSession(storage: ReturnType<typeof makeStorage>) {
  const session: SupabaseWorkspaceSession = {
    accessToken: 'verified-user-token',
    refreshToken: 'verified-refresh-token',
    expiresAt: Date.parse('2026-12-17T21:00:00.000Z'),
    user: { id: ownerId, email: PRIVATE_BREWERY_EMAIL },
  };
  storage.setItem(SUPABASE_SYNC_SESSION_KEY, JSON.stringify(session));
}

function createFetcher(options: {
  sourceRows?: unknown;
  variantRows?: unknown;
  authUser?: { id: string; email: string };
  variantStatus?: number;
  malformedVariantJson?: boolean;
} = {}) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetcher = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/auth/v1/user')) {
      return new Response(JSON.stringify(options.authUser ?? { id: ownerId, email: PRIVATE_BREWERY_EMAIL }), { status: 200 });
    }
    if (url.includes(`/rest/v1/${PRIVATE_BREWERY_DECK_TABLE}?`)) {
      return new Response(JSON.stringify(options.sourceRows ?? [{ deckbox_id: PRIVATE_ALESHA_SOURCE_ID, source_record: sourceRecord }]), { status: 200 });
    }
    if (url.includes(`/rest/v1/${PRIVATE_ALESHA_VARIANTS_TABLE}?`)) {
      if (options.malformedVariantJson) return new Response('not json', { status: 200 });
      return new Response(JSON.stringify(options.variantRows ?? makeRows()), { status: options.variantStatus ?? 200 });
    }
    return new Response('unexpected request', { status: 404 });
  });
  return { fetcher, calls };
}

function dependencies(fetcher: typeof fetch): PrivateBreweryDependencies {
  const sessionStorage = makeStorage();
  installSession(sessionStorage);
  return { sessionStorage, fetcher, now: () => Date.parse('2026-12-17T20:00:00.000Z'), crypto: globalThis.crypto };
}

describe('private Alesha variant validation', () => {
  it('accepts a reviewed 100-card variant with five distinct swaps and a matching add/cut diff', () => {
    const valid = makeVariant(PRIVATE_ALESHA_VARIANT_DEFINITIONS[0].slug);
    expect(validatePrivateAleshaVariant(valid, valid.slug)).toBe(true);
  });

  it('rejects malformed, duplicate, missing, and inconsistent swap data', () => {
    const base = makeVariant(PRIVATE_ALESHA_VARIANT_DEFINITIONS[0].slug);
    expect(validatePrivateAleshaVariant({ ...base, swaps: base.swaps.slice(0, 4) })).toBe(false);
    expect(validatePrivateAleshaVariant({ ...base, swaps: base.swaps.map((swap, index) => index === 1 ? { ...swap, add: base.swaps[0].add } : swap) })).toBe(false);
    expect(validatePrivateAleshaVariant({ ...base, swaps: base.swaps.map((swap) => ({ ...swap, cardUrl: 'https://not-scryfall.example/card' })) })).toBe(false);
    const cutStillPresent = structuredClone(base);
    cutStillPresent.decklist.main[0].quantity -= 1;
    cutStillPresent.decklist.main.push({ name: cutStillPresent.swaps[0].cut, quantity: 1 });
    expect(validatePrivateAleshaVariant(cutStillPresent)).toBe(false);
    const missingAddition = structuredClone(base);
    missingAddition.decklist.main.pop();
    missingAddition.decklist.main[0].quantity += 1;
    expect(validatePrivateAleshaVariant(missingAddition)).toBe(false);
  });
});

describe('private Alesha connector loader', () => {
  it('verifies the approved user before reading owner-filtered source and variant rows with no-store', async () => {
    const { fetcher, calls } = createFetcher({ variantRows: [...makeRows()].reverse() });
    const result = await loadPrivateAleshaConnector(config, dependencies(fetcher));

    expect(calls[0].url).toBe(`${config.url}/auth/v1/user`);
    expect(calls).toHaveLength(3);
    const restCalls = calls.slice(1);
    expect(restCalls.every(({ init }) => init?.cache === 'no-store')).toBe(true);
    for (const call of restCalls) {
      const url = new URL(call.url);
      expect(url.searchParams.get('owner_id')).toBe(`eq.${ownerId}`);
      expect(new Headers(call.init?.headers).get('Authorization')).toBe('Bearer verified-user-token');
      expect(new Headers(call.init?.headers).get('apikey')).toBe(config.anonKey);
    }
    const sourceRequest = restCalls.find(({ url }) => url.includes(PRIVATE_BREWERY_DECK_TABLE));
    const variantsRequest = restCalls.find(({ url }) => url.includes(PRIVATE_ALESHA_VARIANTS_TABLE));
    expect(sourceRequest && new URL(sourceRequest.url).searchParams.get('select')).toBe('deckbox_id,source_record');
    expect(sourceRequest && new URL(sourceRequest.url).searchParams.get('deckbox_id')).toBe(`eq.${PRIVATE_ALESHA_SOURCE_ID}`);
    expect(sourceRequest && new URL(sourceRequest.url).searchParams.get('limit')).toBe('1');
    expect(variantsRequest && new URL(variantsRequest.url).searchParams.get('select')).toBe('variant_key,payload');
    expect(variantsRequest && new URL(variantsRequest.url).searchParams.get('source_deckbox_id')).toBe(`eq.${PRIVATE_ALESHA_SOURCE_ID}`);
    expect(variantsRequest && new URL(variantsRequest.url).searchParams.get('order')).toBe('variant_key.asc');
    expect(variantsRequest && new URL(variantsRequest.url).searchParams.get('limit')).toBe('5');
    expect(result.sourceRecord).toEqual(sourceRecord);
    expect(result.variants.map(({ slug }) => slug)).toEqual(PRIVATE_ALESHA_VARIANT_DEFINITIONS.map(({ slug }) => slug));
  });

  it('does not request private tables before Supabase verifies the approved owner identity', async () => {
    const { fetcher, calls } = createFetcher({ authUser: { id: 'different-owner', email: PRIVATE_BREWERY_EMAIL } });
    await expect(loadPrivateAleshaConnector(config, dependencies(fetcher))).rejects.toThrow('account could not be verified');
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`${config.url}/auth/v1/user`);
  });

  it('rejects partial, duplicate, malformed, and non-200 variant results instead of showing a partial matrix', async () => {
    const rows = makeRows();
    const partial = createFetcher({ variantRows: rows.slice(0, 4) });
    await expect(loadPrivateAleshaConnector(config, dependencies(partial.fetcher))).rejects.toThrow('invalid private Alesha connector shape');

    const duplicateRows = [...rows.slice(0, 4), rows[0]];
    const duplicate = createFetcher({ variantRows: duplicateRows });
    await expect(loadPrivateAleshaConnector(config, dependencies(duplicate.fetcher))).rejects.toThrow('duplicate private Alesha variants');

    const malformed = createFetcher({ malformedVariantJson: true });
    await expect(loadPrivateAleshaConnector(config, dependencies(malformed.fetcher))).rejects.toThrow('invalid private Alesha response');

    const failed = createFetcher({ variantStatus: 500 });
    await expect(loadPrivateAleshaConnector(config, dependencies(failed.fetcher))).rejects.toThrow('could not be read');
  });

  it('requires the separate table to enforce owner-only reads and deny browser writes', () => {
    const migration = readFileSync(resolve(process.cwd(), 'supabase/migrations/20261218000000_private_alesha_variants.sql'), 'utf8');
    expect(migration).toMatch(/create table if not exists public\.mtg_private_alesha_variants/i);
    expect(migration).toMatch(/alter table public\.mtg_private_alesha_variants enable row level security/i);
    expect(migration).toMatch(/alter table public\.mtg_private_alesha_variants force row level security/i);
    expect(migration).toMatch(/revoke all on table public\.mtg_private_alesha_variants from anon, public, authenticated/i);
    expect(migration).toMatch(/grant select on table public\.mtg_private_alesha_variants to authenticated/i);
    expect(migration).toMatch(/auth\.uid\(\) = owner_id[\s\S]*lower\(coalesce\(auth\.jwt\(\) ->> 'email', ''\)\) = 'krisaguero@gmail\.com'/i);
    expect(migration).toMatch(/unique \(owner_id, source_deckbox_id, variant_key\)/i);
    expect(migration).not.toMatch(/grant\s+(?:insert|update|delete|all)\s+on table public\.mtg_private_alesha_variants to authenticated/i);
  });
});
