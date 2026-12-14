import { useEffect, useMemo, useState } from "react";
import { InternalPageNav } from "@/components/InternalPageNav";
import {
  ArrowLeftRight,
  Check,
  Download,
  Plus,
  Search,
  ShieldAlert,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  computeDuplicateDump,
  createSeededPodWorkspace,
  isSupabaseConfigured,
  loadPodWorkspace,
  matchCardAcrossPod,
  mergeInventory,
  parseCollectionCsv,
  savePodWorkspace,
  type CsvSourceFormat,
  type ImportMode,
  type PodWorkspaceState,
  type SetRuleType,
} from "@/lib/podTrading";

export default function PodTradingHub() {
  const [workspace, setWorkspace] = useState<PodWorkspaceState>(() =>
    loadPodWorkspace()
  );
  const [cardQuery, setCardQuery] = useState("");
  const [decklistInput, setDecklistInput] = useState(
    "1 Solemn Simulacrum\n1 Heroic Intervention\n1 Deadly Dispute\n1 Archmage Emeritus"
  );
  const [importMemberId, setImportMemberId] = useState("clancey");
  const [importFormat, setImportFormat] = useState<CsvSourceFormat>("auto");
  const [importMode, setImportMode] = useState<ImportMode>("merge");
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [newMemberName, setNewMemberName] = useState("");
  const [keepCount, setKeepCount] = useState<number>(1);
  const [dumpSetFilter, setDumpSetFilter] = useState<string>("ALL");
  const [newRuleSet, setNewRuleSet] = useState("");
  const [newRuleType, setNewRuleType] = useState<SetRuleType>("ASK_FIRST");

  useEffect(() => {
    savePodWorkspace(workspace);
  }, [workspace]);

  const supabaseLive = isSupabaseConfigured();

  const memberStats = useMemo(() => {
    return workspace.members.map((m) => {
      const rows = workspace.inventory.filter((i) => i.memberId === m.id);
      const totalCopies = rows.reduce((s, r) => s + r.totalQty, 0);
      const tradeCopies = rows.reduce(
        (s, r) => s + Math.max(0, r.totalQty - r.lockedQty),
        0
      );
      return { ...m, uniqueRows: rows.length, totalCopies, tradeCopies };
    });
  }, [workspace]);

  const activeInventory = useMemo(
    () =>
      workspace.inventory.filter(
        (i) => i.memberId === workspace.activeMemberId
      ),
    [workspace]
  );

  const availableSets = useMemo(() => {
    const sets = new Set<string>();
    activeInventory.forEach((i) => {
      if (i.setCode) sets.add(i.setCode.toUpperCase());
    });
    return ["ALL", ...Array.from(sets).sort()];
  }, [activeInventory]);

  const duplicateDump = useMemo(
    () => computeDuplicateDump(activeInventory, keepCount, 1.25, dumpSetFilter),
    [activeInventory, keepCount, dumpSetFilter]
  );

  const singleSearchMatches = useMemo(() => {
    if (!cardQuery.trim()) return [];
    return matchCardAcrossPod(cardQuery, workspace);
  }, [cardQuery, workspace]);

  const decklistMatches = useMemo(() => {
    const lines = decklistInput
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/^\d+\s+/, ""))
      .filter(Boolean);
    return lines.map((name) => ({
      cardName: name,
      matches: matchCardAcrossPod(name, workspace, workspace.activeMemberId),
    }));
  }, [decklistInput, workspace]);

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const { items, detectedFormat } = parseCollectionCsv(
        text,
        importMemberId,
        importFormat
      );
      if (items.length === 0) {
        setImportStatus("Could not detect card rows in CSV.");
        return;
      }
      setWorkspace((prev) => ({
        ...prev,
        inventory: mergeInventory(
          prev.inventory,
          items,
          importMemberId,
          importMode
        ),
      }));
      const memberName =
        workspace.members.find((m) => m.id === importMemberId)?.displayName ||
        importMemberId;
      setImportStatus(
        `Imported ${items.length} rows (${detectedFormat}, ${importMode}) for ${memberName}.`
      );
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newMemberName.trim();
    if (!trimmed) return;
    const id = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!id || workspace.members.some((m) => m.id === id)) return;
    setWorkspace((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        { id, displayName: trimmed, role: "member" },
      ],
    }));
    setNewMemberName("");
  }

  function handleProposeTrade(
    fromMemberId: string,
    cardName: string,
    setCode: string,
    priceUsd: number
  ) {
    if (fromMemberId === workspace.activeMemberId) return;
    const entry = {
      id: `trade-${Date.now()}`,
      fromMemberId,
      toMemberId: workspace.activeMemberId,
      cardName,
      setCode,
      quantity: 1,
      priceUsd,
      status: "PROPOSED" as const,
      note: "Proposed via Pod Trading Hub",
      createdAt: new Date().toISOString(),
    };
    setWorkspace((prev) => ({
      ...prev,
      trades: [entry, ...prev.trades],
    }));
  }

  function handleUpdateTradeStatus(
    tradeId: string,
    status: "COMPLETED" | "DECLINED"
  ) {
    setWorkspace((prev) => ({
      ...prev,
      trades: prev.trades.map((t) =>
        t.id === tradeId ? { ...t, status } : t
      ),
    }));
  }

  function handleAddSetRule(e: React.FormEvent) {
    e.preventDefault();
    const code = newRuleSet.trim().toUpperCase();
    if (!code) return;
    setWorkspace((prev) => {
      const filtered = prev.setRules.filter(
        (r) =>
          !(
            r.memberId === prev.activeMemberId &&
            r.setCode.toUpperCase() === code
          )
      );
      return {
        ...prev,
        setRules: [
          ...filtered,
          { memberId: prev.activeMemberId, setCode: code, rule: newRuleType },
        ],
      };
    });
    setNewRuleSet("");
  }

  function downloadDumpCsv(
    rows: Array<{
      cardName: string;
      setCode: string;
      excessQty: number;
      unitPriceUsd: number;
    }>,
    filename: string
  ) {
    const header = "Quantity,Name,Set code,Unit Price USD\n";
    const body = rows
      .map(
        (r) =>
          `${r.excessQty},"${r.cardName.replace(/"/g, '""')}",${r.setCode},${r.unitPriceUsd.toFixed(2)}`
      )
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  const memberName = (id: string) =>
    workspace.members.find((m) => m.id === id)?.displayName || id;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <InternalPageNav />
      <main
        id="main-content"
        className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6"
      >
        <section className="border-2 border-border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                POD TRADING &amp; DUPLICATE ENGINE · {workspace.podName}
              </div>
              <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                Shared Pod Inventory &amp; Trade Desk
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Compare missing Commander or Battle Box cards across Kris,
                Clancey, and Robert, protect sleeved staples, and split bulk
                duplicates from trade-up holds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                  supabaseLive
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                    : "border-amber-500/50 bg-amber-500/10 text-amber-400"
                }`}
              >
                {supabaseLive
                  ? "Supabase Cloud Sync Active"
                  : "Local Pod Sandbox (Seeded)"}
              </span>
              <button
                type="button"
                onClick={() => setWorkspace(createSeededPodWorkspace())}
                className="border border-border bg-background px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:border-primary hover:text-foreground"
              >
                Reset Demo Pod
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {memberStats.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setWorkspace((prev) => ({ ...prev, activeMemberId: m.id }))
                }
                className={`border p-3 text-left transition-colors ${
                  workspace.activeMemberId === m.id
                    ? "border-primary bg-primary/10"
                    : "border-border bg-background hover:border-primary/50"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span>{m.displayName}</span>
                  <span>{m.role}</span>
                </div>
                <div className="mt-1 font-serif text-xl font-bold">
                  {m.totalCopies} copies
                </div>
                <div className="font-mono text-[11px] text-muted-foreground">
                  {m.tradeCopies} trade-eligible · {m.uniqueRows} rows
                </div>
              </button>
            ))}

            <form
              onSubmit={handleAddMember}
              className="flex flex-col justify-between border border-dashed border-border bg-background p-3"
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                <span>Add Pod Member</span>
              </div>
              <div className="mt-2 flex gap-1.5">
                <input
                  type="text"
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="Friend name..."
                  className="w-full border border-border bg-card px-2 py-1 text-xs focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 border border-primary bg-primary px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-primary-foreground"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>
            </form>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="border border-border bg-card p-5">
            <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
              POD INVENTORY MATCHER
            </div>
            <h2 className="mt-1 font-serif text-xl font-bold">
              Who Has It? (Single Card &amp; Decklist Check)
            </h2>
            <div className="mt-3 flex items-center gap-2 border border-border bg-background px-3 py-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={cardQuery}
                onChange={(e) => setCardQuery(e.target.value)}
                placeholder="Search pod binders (e.g., Solemn, Heroic, Deadly)..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>

            {singleSearchMatches.length > 0 && (
              <div className="mt-3 divide-y divide-border border border-border bg-background">
                {singleSearchMatches.map((m, idx) => (
                  <div
                    key={`${m.memberId}-${m.setCode}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold">{m.memberName}</span>{" "}
                      <span className="font-mono text-[10px] text-muted-foreground">
                        [{m.setCode}] · {m.availableQty} free / {m.totalQty}{" "}
                        total (${m.priceUsd.toFixed(2)})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="border border-border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase">
                        {m.badge.replace(/_/g, " ")}
                      </span>
                      {m.memberId !== workspace.activeMemberId &&
                        m.badge !== "DO_NOT_SUGGEST" &&
                        m.availableQty > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleProposeTrade(
                                m.memberId,
                                cardQuery.trim(),
                                m.setCode,
                                m.priceUsd
                              )
                            }
                            className="border border-primary bg-primary px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-primary-foreground"
                          >
                            Propose
                          </button>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4">
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Paste Missing Cards (1 Card Name per line)
              </label>
              <textarea
                rows={4}
                value={decklistInput}
                onChange={(e) => setDecklistInput(e.target.value)}
                className="mt-1.5 w-full border border-border bg-background p-2.5 font-mono text-xs focus:border-primary focus:outline-none"
              />
              <div className="mt-2 divide-y divide-border border border-border bg-background">
                {decklistMatches.map((row) => (
                  <div
                    key={row.cardName}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold">{row.cardName}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {row.matches.length === 0 ? (
                        <span className="font-mono text-[10px] text-muted-foreground">
                          MISSING IN POD
                        </span>
                      ) : (
                        row.matches.map((m, idx) => (
                          <button
                            key={`${m.memberId}-${idx}`}
                            type="button"
                            disabled={
                              m.badge === "DO_NOT_SUGGEST" || m.availableQty <= 0
                            }
                            onClick={() =>
                              handleProposeTrade(
                                m.memberId,
                                row.cardName,
                                m.setCode,
                                m.priceUsd
                              )
                            }
                            className={`border px-2 py-0.5 font-mono text-[10px] font-bold ${
                              m.badge === "DO_NOT_SUGGEST"
                                ? "border-red-500/40 bg-red-500/10 text-red-400"
                                : m.badge === "ASK_FIRST"
                                  ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                                  : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                            }`}
                          >
                            {m.memberName}: {m.availableQty} ({m.setCode}) ·{" "}
                            {m.badge.replace(/_/g, " ")}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border border-border bg-card p-5">
            <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
              MULTI-SOURCE INVENTORY SYNC
            </div>
            <h2 className="mt-1 font-serif text-xl font-bold">
              Import ManaBox / Moxfield / Deckbox CSV
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-muted-foreground">
                  Collection Owner
                </label>
                <select
                  value={importMemberId}
                  onChange={(e) => setImportMemberId(e.target.value)}
                  className="mt-1 w-full border border-border bg-background px-2.5 py-1.5 text-xs"
                >
                  {workspace.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-muted-foreground">
                  CSV Format
                </label>
                <select
                  value={importFormat}
                  onChange={(e) =>
                    setImportFormat(e.target.value as CsvSourceFormat)
                  }
                  className="mt-1 w-full border border-border bg-background px-2.5 py-1.5 text-xs"
                >
                  <option value="auto">Auto-detect</option>
                  <option value="manabox">ManaBox (primary)</option>
                  <option value="deckbox">Deckbox</option>
                  <option value="archidekt">Archidekt</option>
                  <option value="moxfield">Moxfield</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] font-bold uppercase text-muted-foreground">
                  Mode
                </label>
                <select
                  value={importMode}
                  onChange={(e) => setImportMode(e.target.value as ImportMode)}
                  className="mt-1 w-full border border-border bg-background px-2.5 py-1.5 text-xs"
                >
                  <option value="merge">Merge updates</option>
                  <option value="replace">Replace counts</option>
                </select>
              </div>
            </div>

            <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-primary/60 bg-background px-4 py-4 font-mono text-xs font-bold uppercase tracking-wider text-primary hover:bg-primary/5">
              <Upload className="h-4 w-4" />
              <span>Select CSV File to Import</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>
            {importStatus && (
              <p className="mt-2 font-mono text-xs text-emerald-400">
                {importStatus}
              </p>
            )}

            <div className="mt-5 border-t border-border pt-4">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                <span>
                  Set Guardrails ({memberName(workspace.activeMemberId)})
                </span>
              </div>
              <form onSubmit={handleAddSetRule} className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newRuleSet}
                  onChange={(e) => setNewRuleSet(e.target.value)}
                  placeholder="Set code (e.g. STX)"
                  className="w-32 border border-border bg-background px-2 py-1 font-mono text-xs uppercase"
                />
                <select
                  value={newRuleType}
                  onChange={(e) =>
                    setNewRuleType(e.target.value as SetRuleType)
                  }
                  className="border border-border bg-background px-2 py-1 text-xs"
                >
                  <option value="ASK_FIRST">ASK_FIRST</option>
                  <option value="DO_NOT_SUGGEST">DO_NOT_SUGGEST</option>
                  <option value="OPEN">OPEN</option>
                </select>
                <button
                  type="submit"
                  className="border border-primary bg-primary px-3 py-1 font-mono text-[10px] font-bold uppercase text-primary-foreground"
                >
                  Save Rule
                </button>
              </form>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {workspace.setRules.map((r, idx) => (
                  <span
                    key={`${r.memberId}-${r.setCode}-${idx}`}
                    className="border border-border bg-background px-2 py-0.5 font-mono text-[10px]"
                  >
                    {memberName(r.memberId)} · {r.setCode}: {r.rule}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                  DUPLICATE DUMP &amp; TRADE-UP PROTECTION
                </div>
                <h2 className="mt-1 font-serif text-xl font-bold">
                  Excess Copies ({memberName(workspace.activeMemberId)})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={dumpSetFilter}
                  onChange={(e) => setDumpSetFilter(e.target.value)}
                  className="border border-border bg-background px-2 py-1 font-mono text-xs"
                >
                  {availableSets.map((s) => (
                    <option key={s} value={s}>
                      {s === "ALL" ? "All Sets" : s}
                    </option>
                  ))}
                </select>
                <select
                  value={keepCount}
                  onChange={(e) => setKeepCount(Number(e.target.value))}
                  className="border border-border bg-background px-2 py-1 font-mono text-xs"
                >
                  <option value={1}>Commander (keep 1)</option>
                  <option value={4}>Playset (keep 4)</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase text-amber-400">
                  Trade-Up Shortlist (Hold &ge; $1.25 or $2.50+ excess)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadDumpCsv(
                      duplicateDump.tradeUpShortlist,
                      "trade-up-shortlist.csv"
                    )
                  }
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-primary hover:underline"
                >
                  <Download className="h-3 w-3" /> Export CSV
                </button>
              </div>
              <div className="mt-1.5 divide-y divide-border border border-border bg-background text-xs">
                {duplicateDump.tradeUpShortlist.length === 0 ? (
                  <div className="p-3 text-muted-foreground">
                    No high-value duplicates above keep threshold.
                  </div>
                ) : (
                  duplicateDump.tradeUpShortlist.map((r) => (
                    <div
                      key={`${r.cardName}-${r.setCode}`}
                      className="flex items-center justify-between px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold">{r.cardName}</span>{" "}
                        <span className="font-mono text-[10px] text-muted-foreground">
                          [{r.setCode}] · {r.excessQty} excess ({r.reason})
                        </span>
                      </div>
                      <span className="font-mono font-bold text-amber-400">
                        ${r.excessValueUsd.toFixed(2)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">
                  TradeMagic.gg Bulk Dump
                </span>
                <button
                  type="button"
                  onClick={() =>
                    downloadDumpCsv(
                      duplicateDump.bulkDump,
                      "trademagic-bulk-dump.csv"
                    )
                  }
                  className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-primary hover:underline"
                >
                  <Download className="h-3 w-3" /> Export CSV
                </button>
              </div>
              <div className="mt-1.5 divide-y divide-border border border-border bg-background text-xs">
                {duplicateDump.bulkDump.length === 0 ? (
                  <div className="p-3 text-muted-foreground">
                    No bulk excess copies under current keep rule.
                  </div>
                ) : (
                  duplicateDump.bulkDump.map((r) => (
                    <div
                      key={`${r.cardName}-${r.setCode}`}
                      className="flex items-center justify-between px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold">{r.cardName}</span>{" "}
                        <span className="font-mono text-[10px] text-muted-foreground">
                          [{r.setCode}] · {r.totalQty} owned → {r.excessQty}{" "}
                          dump
                        </span>
                      </div>
                      <span className="font-mono">
                        ${r.excessValueUsd.toFixed(2)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="border border-border bg-card p-5">
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>HOUSEHOLD &amp; POD LEDGER</span>
            </div>
            <h2 className="mt-1 font-serif text-xl font-bold">
              Proposed &amp; Completed Pod Trades
            </h2>
            <div className="mt-3 divide-y divide-border border border-border bg-background">
              {workspace.trades.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold">
                      {t.quantity}x {t.cardName}{" "}
                      <span className="font-mono text-[10px] text-muted-foreground">
                        [{t.setCode}] · ${t.priceUsd.toFixed(2)}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {memberName(t.fromMemberId)} → {memberName(t.toMemberId)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        t.status === "COMPLETED"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                          : t.status === "DECLINED"
                            ? "border-red-500/40 bg-red-500/10 text-red-400"
                            : "border-amber-500/40 bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {t.status}
                    </span>
                    {t.status === "PROPOSED" && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateTradeStatus(t.id, "COMPLETED")
                          }
                          aria-label="Mark completed"
                          className="border border-emerald-500/40 p-1 text-emerald-400 hover:bg-emerald-500/20"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateTradeStatus(t.id, "DECLINED")
                          }
                          aria-label="Decline trade"
                          className="border border-red-500/40 p-1 text-red-400 hover:bg-red-500/20"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <details className="border border-border bg-card p-4 text-xs text-muted-foreground">
          <summary className="cursor-pointer font-mono text-[11px] font-bold uppercase tracking-wider text-foreground">
            Methodology &amp; Supabase schema notes
          </summary>
          <p className="mt-2">
            Pod inventory, set rules (<code>ASK_FIRST</code>,{" "}
            <code>DO_NOT_SUGGEST</code>), duplicate dump exports, and trade
            proposals persist locally in browser storage and map 1:1 to{" "}
            <code>supabase/migrations/20261214_pod_trading_schema.sql</code>{" "}
            (<code>pods</code>, <code>pod_members</code>,{" "}
            <code>inventory_items</code>, <code>set_rules</code>,{" "}
            <code>trade_ledger</code>) with Row-Level Security enabled.
          </p>
        </details>
      </main>
    </div>
  );
}
