import { describe, expect, it } from 'vitest';
import { getAuthorizedSupabaseSession, parseCsv, previewPrivateInventory, PrivateInventoryReplacementRequiredError, uploadPrivateInventory } from './privateInventoryImport';
import type { SupabasePublicConfig } from './supabaseWorkspaceSync';

const OWNER = '00000000-0000-0000-0000-000000000091';
const APPROVED_PROJECT_URL = 'https://oahydekahatdhsxokomo.supabase.co';
const config: SupabasePublicConfig = { url: APPROVED_PROJECT_URL, anonKey: 'synthetic-anon-public' };
const session = {
  accessToken: 'synthetic-access', refreshToken: 'synthetic-refresh', expiresAt: 4102444800000,
  user: { id: OWNER, email: 'synthetic@example.invalid' },
};
const storage = { getItem: (key: string) => key === 'mtg_tracker_supabase_workspace_session_v1' ? JSON.stringify(session) : null, setItem() {}, removeItem() {} };
const localStorage = { getItem: (key: string) => key === 'mtg_tracker_supabase_workspace_sync_opt_in_v1' ? 'true' : null, setItem() {}, removeItem() {} };
const dependencies = (fetcher: typeof fetch) => ({ localStorage, sessionStorage: storage, fetcher });

type Row = Record<string, any>;
type Call = { method: string; pathname: string; query: URLSearchParams };

class SyntheticSupabase {
  snapshots: Row[] = [];
  imports: Row[] = [];
  cards: Row[] = [];
  raw: Row[] = [];
  objects = new Map<string, Uint8Array>();
  calls: Call[] = [];
  failStorage = false;
  corruptStorage = false;
  failCardBatch = false;
  wrongUser = false;

  fetcher = async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const u = new URL(String(input));
    const method = String(init.method || 'GET').toUpperCase();
    const body = init.body && !u.pathname.startsWith('/storage/v1/object/') ? JSON.parse(String(init.body)) : undefined;
    this.calls.push({ method, pathname: u.pathname, query: u.searchParams });
    if (u.pathname === '/auth/v1/token' && method === 'POST') return this.json({ access_token: 'refreshed-access', refresh_token: 'refreshed-refresh', expires_in: 3600, user: { id: OWNER, email: session.user.email } });
    if (u.pathname === '/auth/v1/user') return this.json({ id: this.wrongUser ? 'wrong-user' : OWNER, email: session.user.email });
    if (u.pathname.startsWith('/storage/v1/object/')) {
      const key = u.pathname.replace('/storage/v1/object/mtg-inventory-sources/', '');
      if (method === 'POST') { if (this.failStorage) return this.json({ error: 'storage failure' }, 500); this.objects.set(key, new Uint8Array(await new Response(init.body).arrayBuffer())); return this.json({ Key: key }); }
      const bytes = this.corruptStorage ? new TextEncoder().encode('corrupt') : this.objects.get(key);
      return bytes ? new Response(bytes, { status: 200 }) : this.json({ error: 'not found' }, 404);
    }
    if (u.pathname === '/rest/v1/rpc/activate_mtg_inventory_snapshot' && method === 'POST') {
      const target = this.snapshots.find(row => row.id === body.p_snapshot_id && row.owner_id === OWNER);
      const imports = this.imports.filter(row => row.snapshot_id === body.p_snapshot_id && row.owner_id === OWNER);
      const cards = this.cards.filter(row => row.snapshot_id === body.p_snapshot_id && row.owner_id === OWNER);
      if (!target || imports.length !== 2 || imports.some(row => row.status !== 'complete') || cards.length === 0) return this.json({ error: 'snapshot verification failed' }, 400);
      for (const snapshot of this.snapshots) if (snapshot.owner_id === OWNER && snapshot.status === 'active' && snapshot.id !== target.id) snapshot.status = 'archived';
      target.status = 'active';
      return new Response(null, { status: 204 });
    }
    const match = u.pathname.match(/^\/rest\/v1\/(mtg_inventory_snapshots|mtg_inventory_imports|mtg_inventory_cards|mtg_inventory_import_rows)$/);
    if (!match) return this.json({ error: 'unknown endpoint' }, 404);
    const table = match[1];
    const rows = table === 'mtg_inventory_snapshots' ? this.snapshots : table === 'mtg_inventory_imports' ? this.imports : table === 'mtg_inventory_cards' ? this.cards : this.raw;
    if (method === 'GET') {
      let result = rows.filter(row => this.matches(row, u.searchParams));
      const order = u.searchParams.get('order');
      if (order?.startsWith('id')) result = [...result].sort((a, b) => String(a.id).localeCompare(String(b.id)));
      const offset = Number(u.searchParams.get('offset') || 0), limit = Number(u.searchParams.get('limit') || 100);
      result = result.slice(offset, offset + limit);
      const select = u.searchParams.get('select');
      return this.json(result.map(row => select && select !== '*' ? Object.fromEntries(select.split(',').map(key => [key, row[key]])) : { ...row }));
    }
    if (method === 'POST') {
      if (table === 'mtg_inventory_cards' && this.failCardBatch) return this.json({ error: 'card failure' }, 500);
      const incoming: Row[] = Array.isArray(body) ? body : [body];
      const returned: Row[] = [];
      for (const item of incoming) {
        const key = table === 'mtg_inventory_snapshots' ? item.id
          : table === 'mtg_inventory_imports' ? `${item.snapshot_id}|${item.source_hash}`
            : table === 'mtg_inventory_cards' ? `${item.snapshot_id}|${item.identity_key}`
              : `${item.import_id}|${item.source_row}`;
        const rowKey = (row: Row) => table === 'mtg_inventory_snapshots' ? row.id
          : table === 'mtg_inventory_imports' ? `${row.snapshot_id}|${row.source_hash}`
            : table === 'mtg_inventory_cards' ? `${row.snapshot_id}|${row.identity_key}`
              : `${row.import_id}|${row.source_row}`;
        const index = rows.findIndex(row => rowKey(row) === key);
        const actual = table === 'mtg_inventory_cards' ? this.reorderJsonb(item) : { ...item };
        if (index >= 0) rows[index] = { ...rows[index], ...actual }; else rows.push({ ...actual });
        returned.push({ ...actual });
      }
      return this.json(returned);
    }
    if (method === 'PATCH') {
      for (const row of rows) if (this.matches(row, u.searchParams)) Object.assign(row, body);
      return this.json([]);
    }
    return this.json({ error: 'method' }, 405);
  };

  private reorderJsonb(row: Row) {
    if (!row.provenance) return { ...row };
    const p = row.provenance;
    return { ...row, provenance: { source_hashes: p.source_hashes, source_quantities: p.source_quantities, unresolved_overlap_quantity: p.unresolved_overlap_quantity, possible_overlap: p.possible_overlap, row_indices: p.row_indices, count: p.count, identity: p.identity, source: p.source } };
  }
  private matches(row: Row, q: URLSearchParams) {
    for (const [key, value] of q.entries()) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(key)) continue;
      const eq = value.match(/^eq\.(.*)$/);
      if (eq && String(row[key]) !== decodeURIComponent(eq[1])) return false;
      const inside = value.match(/^in\.\((.*)\)$/);
      if (inside && !inside[1].split(',').map(decodeURIComponent).includes(String(row[key]))) return false;
    }
    return true;
  }
  private json(value: unknown, status = 200) { return new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } }); }
}

function files(cardCount = 2) {
  const manaRows = Array.from({ length: cardCount }, (_, i) => `Card ${i + 1},${i + 1},sid-${i + 1},Normal,English,NM,false,false,false,false`).join('\n');
  const deckFinish = cardCount > 2 ? 'normal' : 'foil';
  const deckRows = ['Boots,5,sid-1,normal,en,near mint,,,2,false,false,false', ...Array.from({ length: Math.max(0, cardCount - 1) }, (_, i) => `Deck ${i + 2},1,sid-${i + 2},${deckFinish},English,NM,,,0,false,false,false`)].join('\n');
  return [
    { source: 'manabox' as const, file: new File([`Name,Quantity,Scryfall ID,Foil,Language,Condition,Signed,Altered,Misprint,Proxy\n${manaRows}`], 'mana.csv', { type: 'text/csv' }) },
    { source: 'deckbox' as const, file: new File([`Name,Count,Scryfall ID,Foil,Language,Condition,Edition Code,Card Number,Tradelist Count,Signed,Altered Art,Misprint\n${deckRows}`], 'deck.csv', { type: 'text/csv' }) },
  ];
}
async function prepared(cardCount = 2) { const fs = files(cardCount); return { fs, preview: await previewPrivateInventory(fs) }; }
function dbMutations(server: SyntheticSupabase) { return server.calls.filter(c => c.pathname.startsWith('/rest/v1/') && !c.pathname.includes('/rpc/') && ['POST', 'PATCH'].includes(c.method)); }


describe('private inventory import', () => {
  it('parses quoted commas, escaped quotes, and embedded newlines', () => {
    expect(parseCsv('Name,Quantity\n"Boots, Swiftfoot",2\n"A ""quoted"" card",1\n"line one\nline two",3')).toEqual([
      ['Name', 'Quantity'], ['Boots, Swiftfoot', '2'], ['A "quoted" card', '1'], ['line one\nline two', '3'],
    ]);
  });

  it('normalizes both sources and takes max per canonical key, not sum', async () => {
    const { preview } = await prepared();
    expect(preview.rows).toBe(4); expect(preview.copies).toBe(9); expect(preview.canonicalEntries).toBe(3);
    expect(preview.cards.find(c => c.identity === 'sid-1')?.quantity).toBe(5);
    expect(preview.cards.find(c => c.identity === 'sid-1')?.provenance.source_quantities).toEqual({ manabox: 1, deckbox: 5 });
  });

  it('uploads, verifies, activates a private snapshot, and reuses an identical pair', async () => {
    const { preview } = await prepared(); const server = new SyntheticSupabase();
    const result = await uploadPrivateInventory(preview, config, dependencies(server.fetcher));
    expect(result).toEqual({ sources: 2, cards: 3 }); expect(server.snapshots).toHaveLength(1); expect(server.snapshots[0].status).toBe('active');
    expect(server.imports).toHaveLength(2); expect(server.cards).toHaveLength(3); expect(server.raw).toHaveLength(4);
    expect(server.imports.every(row => row.status === 'complete')).toBe(true); expect(new Set(server.cards.map(row => row.identity_key)).size).toBe(3);
    const before = { snapshots: server.snapshots.length, imports: server.imports.length, cards: server.cards.length, raw: server.raw.length };
    await uploadPrivateInventory(preview, config, dependencies(server.fetcher));
    expect(server.snapshots).toHaveLength(before.snapshots); expect(server.imports).toHaveLength(before.imports);
    expect(server.cards).toHaveLength(before.cards); expect(server.raw).toHaveLength(before.raw);
  });

  it('requires a new explicit confirmation for each changed pair and archives only after verified activation', async () => {
    const first = await prepared(2); const changed = await prepared(3); const server = new SyntheticSupabase();
    await uploadPrivateInventory(first.preview, config, dependencies(server.fetcher));
    const beforeCalls = dbMutations(server).length;
    await expect(uploadPrivateInventory(changed.preview, config, dependencies(server.fetcher))).rejects.toBeInstanceOf(PrivateInventoryReplacementRequiredError);
    expect(dbMutations(server)).toHaveLength(beforeCalls);
    expect(server.snapshots).toHaveLength(1); expect(server.snapshots[0].status).toBe('active');
    await uploadPrivateInventory(changed.preview, config, dependencies(server.fetcher), undefined, true);
    expect(server.snapshots).toHaveLength(2);
    expect(server.snapshots.filter(row => row.status === 'active')).toHaveLength(1);
    expect(server.snapshots.filter(row => row.status === 'archived')).toHaveLength(1);
    expect(server.imports.every(row => row.status === 'complete')).toBe(true);
  });

  it('refuses an unapproved project and wrong authenticated user without writes', async () => {
    const { preview } = await prepared(); const project = new SyntheticSupabase();
    await expect(uploadPrivateInventory(preview, { ...config, url: 'https://other.supabase.co' }, dependencies(project.fetcher))).rejects.toThrow();
    expect(project.calls).toHaveLength(0);
    const auth = new SyntheticSupabase(); auth.wrongUser = true;
    await expect(uploadPrivateInventory(preview, config, dependencies(auth.fetcher))).rejects.toThrow();
    expect(dbMutations(auth)).toHaveLength(0);
  });

  it('refreshes an expired tab session and stores the refreshed token before importing', async () => {
    let stored = JSON.stringify({ ...session, expiresAt: 0 });
    const expiredStorage = {
      getItem: (key: string) => key === 'mtg_tracker_supabase_workspace_session_v1' ? stored : null,
      setItem: (_key: string, value: string) => { stored = value; },
      removeItem() {},
    };
    const server = new SyntheticSupabase();
    const refreshed = await getAuthorizedSupabaseSession(config, { localStorage, sessionStorage: expiredStorage, fetcher: server.fetcher });
    expect(refreshed.accessToken).toBe('refreshed-access');
    expect(JSON.parse(stored).accessToken).toBe('refreshed-access');
    expect(server.calls.some(call => call.pathname === '/auth/v1/token' && call.method === 'POST')).toBe(true);
  });

  it('leaves staged imports inactive on storage failure or card-batch failure', async () => {
    const { preview } = await prepared(); const storageFailure = new SyntheticSupabase(); storageFailure.failStorage = true;
    await expect(uploadPrivateInventory(preview, config, dependencies(storageFailure.fetcher))).rejects.toThrow();
    expect(storageFailure.imports.every(row => row.status === 'pending')).toBe(true); expect(storageFailure.snapshots[0].status).toBe('staging');
    const cardFailure = new SyntheticSupabase(); cardFailure.failCardBatch = true;
    await expect(uploadPrivateInventory(preview, config, dependencies(cardFailure.fetcher))).rejects.toThrow();
    expect(cardFailure.imports.every(row => row.status === 'pending')).toBe(true); expect(cardFailure.snapshots[0].status).toBe('staging');
  });

  it('does not complete an import when verification reads corrupted storage', async () => {
    const { preview } = await prepared(); const server = new SyntheticSupabase(); server.corruptStorage = true;
    await expect(uploadPrivateInventory(preview, config, dependencies(server.fetcher))).rejects.toThrow();
    expect(server.imports.every(row => row.status === 'pending')).toBe(true); expect(server.snapshots[0].status).toBe('staging');
  });

  it('uses batches for more than 100 cards', async () => {
    const large = await prepared(101); const server = new SyntheticSupabase();
    await uploadPrivateInventory(large.preview, config, dependencies(server.fetcher));
    expect(server.cards).toHaveLength(101); expect(server.raw).toHaveLength(202);
    expect(server.calls.filter(c => c.method === 'POST' && c.pathname.endsWith('mtg_inventory_cards'))).toHaveLength(2);
    expect(server.snapshots.filter(row => row.status === 'active')).toHaveLength(1);
  });
});
