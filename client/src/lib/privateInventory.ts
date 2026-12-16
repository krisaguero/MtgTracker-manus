import type { OwnedCard } from './manaboxParser';
import { getAuthorizedSupabaseSession, type SupabasePublicConfig, type SupabaseSyncDependencies } from './supabaseWorkspaceSync';

export interface PrivateInventorySnapshot { cards: OwnedCard[]; printingEntries: number; copies: number; conservativeEntries: number }
export function privateInventoryOwnedMap(snapshot: PrivateInventorySnapshot | null): Map<string, number> | null {
  if (!snapshot || snapshot.cards.length === 0) return null;
  const owned = new Map<string, number>();
  for (const card of snapshot.cards) {
    const key = card.name.trim().toLowerCase();
    if (!key) continue;
    owned.set(key, (owned.get(key) ?? 0) + Math.max(0, Math.floor(card.quantity)));
  }
  return owned.size ? owned : null;
}

/** Requires an authenticated private Supabase session. RLS is the boundary; owner filtering is defense in depth. */
export async function loadPrivatePrimaryInventory(config: SupabasePublicConfig, dependencies?: SupabaseSyncDependencies): Promise<PrivateInventorySnapshot> {
  const session = await getAuthorizedSupabaseSession(config, dependencies);
  const fetcher = dependencies?.fetcher || fetch;
  const auth = { headers: { apikey: config.anonKey, Authorization: `Bearer ${session.accessToken}` }, cache: 'no-store' as RequestCache };
  const snapshotQuery = new URLSearchParams({ select: 'id,status', owner_id: `eq.${session.user.id}`, status: 'eq.active', limit: '2' });
  const snapshotResponse = await fetcher(`${config.url}/rest/v1/mtg_inventory_snapshots?${snapshotQuery}`, auth);
  if (!snapshotResponse.ok) throw new Error('Private inventory snapshot could not be verified. Nothing was restored.');
  const snapshots: unknown = await snapshotResponse.json();
  const activeSnapshots = Array.isArray(snapshots) ? snapshots as Array<{ id?: unknown; status?: unknown }> : [];
  if (activeSnapshots.length !== 1 || typeof activeSnapshots[0]?.id !== 'string' || activeSnapshots[0].status !== 'active') {
    throw new Error('There is no single active private inventory snapshot. Complete a reviewed import before viewing counts.');
  }
  const snapshotId = activeSnapshots[0].id;

  const importsQuery = new URLSearchParams({ select: 'id,status,source_hash', owner_id: `eq.${session.user.id}`, snapshot_id: `eq.${snapshotId}`, order: 'id.asc', limit: '10' });
  const importsResponse = await fetcher(`${config.url}/rest/v1/mtg_inventory_imports?${importsQuery}`, auth);
  if (!importsResponse.ok) throw new Error('Private inventory import status could not be verified. Nothing was restored.');
  const imports: unknown = await importsResponse.json();
  const importRows = Array.isArray(imports) ? imports as Array<{ status?: unknown; source_hash?: unknown }> : [];
  if (importRows.length !== 2 || importRows.some(row => row.status !== 'complete' || typeof row.source_hash !== 'string') || new Set(importRows.map(row => row.source_hash)).size !== 2) {
    throw new Error('A complete two-file private inventory import is not available. Retry the same source files before viewing counts. Nothing was restored.');
  }

  const cards: OwnedCard[] = [];
  let conservativeEntries = 0;
  for (let offset = 0; ; offset += 500) {
    const query = new URLSearchParams({ select: 'id,name,quantity,set_code,collector_number,scryfall_id,finish,language,condition,proxy,merge_status,trade_quantity', owner_id: `eq.${session.user.id}`, snapshot_id: `eq.${snapshotId}`, order: 'id.asc', limit: '500', offset: String(offset) });
    const response = await fetcher(`${config.url}/rest/v1/mtg_inventory_cards?${query}`, auth);
    if (!response.ok) throw new Error('Private inventory could not be loaded. Check your account and project configuration.');
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error('Unsupported private inventory response. Nothing was restored.');
    for (const row of rows) {
      if (!row || typeof row.name !== 'string' || !Number.isSafeInteger(row.quantity) || row.quantity <= 0) throw new Error('Private inventory validation failed. Nothing was restored.');
      cards.push({ name: row.name, quantity: row.quantity, setCode: row.set_code || undefined, collectorNumber: row.collector_number || undefined, scryfallId: row.scryfall_id || undefined, finish: row.finish || undefined, language: row.language || undefined, condition: row.condition || undefined, tradeQuantity: Math.min(row.quantity, Math.max(0, Math.floor(Number(row.trade_quantity) || 0))), ...(row.proxy ? { proxy: true } : {}) });
      if (row.merge_status === 'conservative_max') conservativeEntries++;
    }
    if (rows.length < 500) break;
    if (offset >= 1000000) throw new Error('Inventory is too large for this restore. Nothing was changed.');
  }
  return { cards, printingEntries: cards.length, copies: cards.reduce((sum, card) => sum + card.quantity, 0), conservativeEntries };
}
