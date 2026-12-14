export type CsvSourceFormat =
  | "auto"
  | "manabox"
  | "deckbox"
  | "archidekt"
  | "moxfield";

export type ImportMode = "merge" | "replace";

export type SetRuleType = "OPEN" | "ASK_FIRST" | "DO_NOT_SUGGEST";

export type TradeStatus = "PROPOSED" | "COMPLETED" | "DECLINED";

export interface PodMember {
  id: string;
  displayName: string;
  role: "owner" | "member";
}

export interface PodInventoryItem {
  id: string;
  memberId: string;
  cardName: string;
  setCode: string;
  collectorNumber: string;
  foil: string;
  condition: string;
  totalQty: number;
  lockedQty: number;
  priceUsd: number;
  sourceFormat: Exclude<CsvSourceFormat, "auto">;
}

export interface PodSetRule {
  memberId: string;
  setCode: string;
  rule: SetRuleType;
  note?: string;
}

export interface PodTradeEntry {
  id: string;
  fromMemberId: string;
  toMemberId: string;
  cardName: string;
  setCode: string;
  quantity: number;
  priceUsd: number;
  status: TradeStatus;
  note?: string;
  createdAt: string;
}

export interface PodWorkspaceState {
  podName: string;
  inviteCode: string;
  activeMemberId: string;
  members: PodMember[];
  inventory: PodInventoryItem[];
  setRules: PodSetRule[];
  trades: PodTradeEntry[];
}

export interface PodMatchCandidate {
  memberId: string;
  memberName: string;
  totalQty: number;
  availableQty: number;
  setCode: string;
  priceUsd: number;
  rule: SetRuleType;
  badge: "EASY_1_OFF" | "ASK_FIRST" | "DO_NOT_SUGGEST" | "LOCKED_IN_DECKS";
}

export interface DuplicateDumpResult {
  bulkDump: Array<{
    cardName: string;
    setCode: string;
    totalQty: number;
    keepQty: number;
    excessQty: number;
    unitPriceUsd: number;
    excessValueUsd: number;
  }>;
  tradeUpShortlist: Array<{
    cardName: string;
    setCode: string;
    totalQty: number;
    keepQty: number;
    excessQty: number;
    unitPriceUsd: number;
    excessValueUsd: number;
    reason: string;
  }>;
}

const STORAGE_KEY = "mtgtracker-pod-trading-v1";

export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return Boolean(url && key);
}

export function createSeededPodWorkspace(): PodWorkspaceState {
  return {
    podName: "Chandler Commander Pod",
    inviteCode: "POD-KRIS-CLANCEY-ROB",
    activeMemberId: "kris",
    members: [
      { id: "kris", displayName: "Kris (You)", role: "owner" },
      { id: "clancey", displayName: "Clancey", role: "member" },
      { id: "robert", displayName: "Robert", role: "member" },
    ],
    inventory: [
      {
        id: "kris-sol-ring",
        memberId: "kris",
        cardName: "Sol Ring",
        setCode: "CMR",
        collectorNumber: "332",
        foil: "normal",
        condition: "near_mint",
        totalQty: 6,
        lockedQty: 4,
        priceUsd: 1.45,
        sourceFormat: "manabox",
      },
      {
        id: "kris-bestial-bloodline",
        memberId: "kris",
        cardName: "Bestial Bloodline",
        setCode: "WOE",
        collectorNumber: "162",
        foil: "normal",
        condition: "near_mint",
        totalQty: 5,
        lockedQty: 1,
        priceUsd: 0.35,
        sourceFormat: "manabox",
      },
      {
        id: "kris-untimely-malfunction",
        memberId: "kris",
        cardName: "Untimely Malfunction",
        setCode: "DSK",
        collectorNumber: "161",
        foil: "normal",
        condition: "near_mint",
        totalQty: 3,
        lockedQty: 1,
        priceUsd: 10.99,
        sourceFormat: "manabox",
      },
      {
        id: "kris-arixmethes",
        memberId: "kris",
        cardName: "Arixmethes, Slumbering Isle",
        setCode: "2XM",
        collectorNumber: "189",
        foil: "normal",
        condition: "near_mint",
        totalQty: 3,
        lockedQty: 1,
        priceUsd: 4.49,
        sourceFormat: "manabox",
      },
      {
        id: "clancey-solemn",
        memberId: "clancey",
        cardName: "Solemn Simulacrum",
        setCode: "M21",
        collectorNumber: "239",
        foil: "normal",
        condition: "near_mint",
        totalQty: 3,
        lockedQty: 1,
        priceUsd: 1.25,
        sourceFormat: "manabox",
      },
      {
        id: "clancey-lightning-greaves",
        memberId: "clancey",
        cardName: "Lightning Greaves",
        setCode: "CMM",
        collectorNumber: "398",
        foil: "normal",
        condition: "near_mint",
        totalQty: 2,
        lockedQty: 1,
        priceUsd: 5.5,
        sourceFormat: "manabox",
      },
      {
        id: "clancey-season-growth",
        memberId: "clancey",
        cardName: "Season of Growth",
        setCode: "WOE",
        collectorNumber: "184",
        foil: "normal",
        condition: "near_mint",
        totalQty: 2,
        lockedQty: 0,
        priceUsd: 0.59,
        sourceFormat: "manabox",
      },
      {
        id: "clancey-stx-archmage",
        memberId: "clancey",
        cardName: "Archmage Emeritus",
        setCode: "STX",
        collectorNumber: "37",
        foil: "normal",
        condition: "near_mint",
        totalQty: 1,
        lockedQty: 0,
        priceUsd: 2.99,
        sourceFormat: "manabox",
      },
      {
        id: "robert-heroic-intervention",
        memberId: "robert",
        cardName: "Heroic Intervention",
        setCode: "CMM",
        collectorNumber: "295",
        foil: "normal",
        condition: "near_mint",
        totalQty: 2,
        lockedQty: 1,
        priceUsd: 9.25,
        sourceFormat: "moxfield",
      },
      {
        id: "robert-deadly-dispute",
        memberId: "robert",
        cardName: "Deadly Dispute",
        setCode: "CLB",
        collectorNumber: "124",
        foil: "normal",
        condition: "near_mint",
        totalQty: 4,
        lockedQty: 1,
        priceUsd: 1.85,
        sourceFormat: "moxfield",
      },
    ],
    setRules: [
      { memberId: "clancey", setCode: "WOE", rule: "ASK_FIRST", note: "Heavy pool — ask Clancey first" },
      { memberId: "clancey", setCode: "LCI", rule: "ASK_FIRST", note: "Heavy pool — ask Clancey first" },
      { memberId: "clancey", setCode: "MH3", rule: "ASK_FIRST", note: "Heavy pool — ask Clancey first" },
      { memberId: "clancey", setCode: "TMT", rule: "ASK_FIRST", note: "Heavy pool — ask Clancey first" },
      { memberId: "clancey", setCode: "STX", rule: "DO_NOT_SUGGEST", note: "Strixhaven binder off-limits" },
    ],
    trades: [
      {
        id: "trade-1",
        fromMemberId: "kris",
        toMemberId: "clancey",
        cardName: "Season of Growth",
        setCode: "WOE",
        quantity: 1,
        priceUsd: 0.59,
        status: "COMPLETED",
        note: "Household binder swap",
        createdAt: "2026-12-12T18:00:00Z",
      },
      {
        id: "trade-2",
        fromMemberId: "clancey",
        toMemberId: "kris",
        cardName: "Solemn Simulacrum",
        setCode: "M21",
        quantity: 1,
        priceUsd: 1.25,
        status: "PROPOSED",
        note: "Commander Dilemma 1-off trade",
        createdAt: "2026-12-14T08:00:00Z",
      },
    ],
  };
}

export function loadPodWorkspace(): PodWorkspaceState {
  if (typeof window === "undefined") return createSeededPodWorkspace();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeededPodWorkspace();
    const parsed = JSON.parse(raw) as PodWorkspaceState;
    if (!parsed || !Array.isArray(parsed.members)) return createSeededPodWorkspace();
    return parsed;
  } catch {
    return createSeededPodWorkspace();
  }
}

export function savePodWorkspace(state: PodWorkspaceState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseCollectionCsv(
  csvText: string,
  memberId: string,
  format: CsvSourceFormat = "auto"
): { items: PodInventoryItem[]; detectedFormat: Exclude<CsvSourceFormat, "auto"> } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { items: [], detectedFormat: "manabox" };

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (names: string[]) =>
    headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

  let detected: Exclude<CsvSourceFormat, "auto"> =
    format === "auto" ? "manabox" : format;
  if (format === "auto") {
    if (headers.includes("tradelist count")) detected = "deckbox";
    else if (headers.includes("edition") && headers.includes("count")) detected = "moxfield";
    else if (headers.includes("set name") && headers.includes("quantity")) detected = "archidekt";
    else detected = "manabox";
  }

  const nameCol = idx(["name", "card name", "card"]);
  const qtyCol = idx(["quantity", "count", "qty"]);
  const setCol = idx(["set code", "edition code", "edition", "set"]);
  const numCol = idx(["collector number", "card number", "number"]);
  const foilCol = idx(["foil", "printing"]);
  const condCol = idx(["condition"]);
  const priceCol = idx(["purchase price", "price", "tcgplayer market price"]);

  if (nameCol === -1) return { items: [], detectedFormat: detected };

  const items: PodInventoryItem[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const cardName = (cols[nameCol] || "").trim();
    if (!cardName) continue;
    const totalQty = Math.max(0, Number.parseInt(cols[qtyCol] || "1", 10) || 1);
    const setCode = (setCol >= 0 ? cols[setCol] : "").toUpperCase().slice(0, 8);
    const collectorNumber = numCol >= 0 ? cols[numCol] || "" : "";
    const foil = foilCol >= 0 && cols[foilCol] ? cols[foilCol].toLowerCase() : "normal";
    const condition = condCol >= 0 && cols[condCol] ? cols[condCol].toLowerCase() : "near_mint";
    const rawPrice = priceCol >= 0 ? (cols[priceCol] || "").replace(/[^0-9.]/g, "") : "0";
    const priceUsd = Number.parseFloat(rawPrice) || 0;

    items.push({
      id: `${memberId}-${cardName.toLowerCase()}-${setCode}-${foil}-${collectorNumber}-${i}`,
      memberId,
      cardName,
      setCode,
      collectorNumber,
      foil,
      condition,
      totalQty,
      lockedQty: 0,
      priceUsd,
      sourceFormat: detected,
    });
  }

  return { items, detectedFormat: detected };
}

export function mergeInventory(
  existing: PodInventoryItem[],
  incoming: PodInventoryItem[],
  memberId: string,
  mode: ImportMode
): PodInventoryItem[] {
  const others = existing.filter((i) => i.memberId !== memberId);
  if (mode === "replace") {
    return [...others, ...incoming];
  }
  const byKey = new Map<string, PodInventoryItem>();
  for (const item of existing.filter((i) => i.memberId === memberId)) {
    const key = `${item.cardName.toLowerCase()}|${item.setCode.toLowerCase()}|${item.foil.toLowerCase()}`;
    byKey.set(key, { ...item });
  }
  for (const item of incoming) {
    const key = `${item.cardName.toLowerCase()}|${item.setCode.toLowerCase()}|${item.foil.toLowerCase()}`;
    const prev = byKey.get(key);
    if (prev) {
      prev.totalQty += item.totalQty;
      if (item.priceUsd > 0) prev.priceUsd = item.priceUsd;
    } else {
      byKey.set(key, { ...item });
    }
  }
  return [...others, ...Array.from(byKey.values())];
}

export function matchCardAcrossPod(
  cardName: string,
  state: PodWorkspaceState,
  excludeMemberId?: string
): PodMatchCandidate[] {
  const target = cardName.trim().toLowerCase();
  if (!target) return [];

  const matches: PodMatchCandidate[] = [];
  for (const member of state.members) {
    if (excludeMemberId && member.id === excludeMemberId) continue;
    const rows = state.inventory.filter(
      (item) =>
        item.memberId === member.id &&
        item.cardName.toLowerCase().includes(target)
    );
    if (rows.length === 0) continue;

    for (const row of rows) {
      const availableQty = Math.max(0, row.totalQty - row.lockedQty);
      const ruleObj = state.setRules.find(
        (r) =>
          r.memberId === member.id &&
          r.setCode.toUpperCase() === row.setCode.toUpperCase()
      );
      const rule: SetRuleType = ruleObj?.rule ?? "OPEN";
      let badge: PodMatchCandidate["badge"] = "EASY_1_OFF";
      if (rule === "DO_NOT_SUGGEST") badge = "DO_NOT_SUGGEST";
      else if (availableQty <= 0) badge = "LOCKED_IN_DECKS";
      else if (rule === "ASK_FIRST") badge = "ASK_FIRST";

      matches.push({
        memberId: member.id,
        memberName: member.displayName,
        totalQty: row.totalQty,
        availableQty,
        setCode: row.setCode,
        priceUsd: row.priceUsd,
        rule,
        badge,
      });
    }
  }
  return matches;
}

export function computeDuplicateDump(
  items: PodInventoryItem[],
  keepCount: number,
  highValueThresholdUsd = 1.25,
  setFilter = "ALL"
): DuplicateDumpResult {
  const bulkDump: DuplicateDumpResult["bulkDump"] = [];
  const tradeUpShortlist: DuplicateDumpResult["tradeUpShortlist"] = [];

  for (const item of items) {
    if (setFilter !== "ALL" && item.setCode.toUpperCase() !== setFilter.toUpperCase()) {
      continue;
    }
    const excessQty = Math.max(0, item.totalQty - Math.max(keepCount, item.lockedQty));
    if (excessQty <= 0) continue;

    const excessValueUsd = Number((excessQty * item.priceUsd).toFixed(2));
    if (item.priceUsd >= highValueThresholdUsd || excessValueUsd >= 2.5) {
      tradeUpShortlist.push({
        cardName: item.cardName,
        setCode: item.setCode,
        totalQty: item.totalQty,
        keepQty: Math.max(keepCount, item.lockedQty),
        excessQty,
        unitPriceUsd: item.priceUsd,
        excessValueUsd,
        reason:
          item.priceUsd >= 3
            ? "HIGH SINGLE-CARD PRICE"
            : "STRONG DUPLICATE VALUE",
      });
    } else {
      bulkDump.push({
        cardName: item.cardName,
        setCode: item.setCode,
        totalQty: item.totalQty,
        keepQty: Math.max(keepCount, item.lockedQty),
        excessQty,
        unitPriceUsd: item.priceUsd,
        excessValueUsd,
      });
    }
  }

  return {
    bulkDump: bulkDump.sort((a, b) => b.excessValueUsd - a.excessValueUsd),
    tradeUpShortlist: tradeUpShortlist.sort(
      (a, b) => b.excessValueUsd - a.excessValueUsd
    ),
  };
}

export async function fetchPodWorkspaceFromSupabase(
  podId: string
): Promise<Partial<PodWorkspaceState> | null> {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  try {
    const [membersRes, invRes, rulesRes, tradesRes] = await Promise.all([
      fetch(`${url}/rest/v1/pod_members?pod_id=eq.${encodeURIComponent(podId)}&select=id,display_name,role`, { headers }),
      fetch(`${url}/rest/v1/inventory_items?pod_id=eq.${encodeURIComponent(podId)}&select=id,member_id,card_name,set_code,collector_number,foil,condition,total_qty,locked_qty,price_usd,source_format`, { headers }),
      fetch(`${url}/rest/v1/set_rules?pod_id=eq.${encodeURIComponent(podId)}&select=member_id,set_code,rule,note`, { headers }),
      fetch(`${url}/rest/v1/trade_ledger?pod_id=eq.${encodeURIComponent(podId)}&order=created_at.desc&select=id,from_member_id,to_member_id,card_name,set_code,quantity,price_usd,status,note,created_at`, { headers }),
    ]);
    if (!membersRes.ok || !invRes.ok) return null;
    const [membersRaw, invRaw, rulesRaw, tradesRaw] = await Promise.all([
      membersRes.json(),
      invRes.json(),
      rulesRes.ok ? rulesRes.json() : [],
      tradesRes.ok ? tradesRes.json() : [],
    ]);
    return {
      members: (membersRaw as Array<Record<string, unknown>>).map((m) => ({
        id: String(m.id),
        displayName: String(m.display_name),
        role: m.role === "owner" ? "owner" : "member",
      })),
      inventory: (invRaw as Array<Record<string, unknown>>).map((r) => ({
        id: String(r.id),
        memberId: String(r.member_id),
        cardName: String(r.card_name),
        setCode: String(r.set_code ?? ""),
        collectorNumber: String(r.collector_number ?? ""),
        foil: String(r.foil ?? "normal"),
        condition: String(r.condition ?? "near_mint"),
        totalQty: Number(r.total_qty ?? 0),
        lockedQty: Number(r.locked_qty ?? 0),
        priceUsd: Number(r.price_usd ?? 0),
        sourceFormat: (String(r.source_format ?? "manabox") as Exclude<CsvSourceFormat, "auto">),
      })),
      setRules: (rulesRaw as Array<Record<string, unknown>>).map((sr) => ({
        memberId: String(sr.member_id),
        setCode: String(sr.set_code),
        rule: String(sr.rule) as SetRuleType,
        note: sr.note ? String(sr.note) : undefined,
      })),
      trades: (tradesRaw as Array<Record<string, unknown>>).map((t) => ({
        id: String(t.id),
        fromMemberId: String(t.from_member_id),
        toMemberId: String(t.to_member_id),
        cardName: String(t.card_name),
        setCode: String(t.set_code ?? ""),
        quantity: Number(t.quantity ?? 1),
        priceUsd: Number(t.price_usd ?? 0),
        status: String(t.status ?? "PROPOSED") as TradeStatus,
        note: t.note ? String(t.note) : undefined,
        createdAt: String(t.created_at ?? new Date().toISOString()),
      })),
    };
  } catch {
    return null;
  }
}
