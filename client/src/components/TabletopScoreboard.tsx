import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Crown,
  RotateCcw,
  Skull,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import type { UnifiedBattleBoxDeck } from "@/lib/unifiedBattleBox";

export const CLANCEY_LOG_STORAGE_KEY = "mtgtracker-clancey-log";

export interface GameNightWinEntry {
  id: string;
  dateIso: string;
  deckId: string;
  deckTitle: string;
  pilot: string;
  cardOfTheNight: string;
  notes?: string;
}

export interface ClanceyLogState {
  pilotedDeckIds: string[];
  wins: GameNightWinEntry[];
}

export function loadClanceyLog(): ClanceyLogState {
  if (typeof window === "undefined") {
    return { pilotedDeckIds: [], wins: [] };
  }
  try {
    const raw = window.localStorage.getItem(CLANCEY_LOG_STORAGE_KEY);
    if (!raw) return { pilotedDeckIds: [], wins: [] };
    const parsed = JSON.parse(raw) as Partial<ClanceyLogState>;
    return {
      pilotedDeckIds: Array.isArray(parsed.pilotedDeckIds)
        ? parsed.pilotedDeckIds.filter((id): id is string => typeof id === "string")
        : [],
      wins: Array.isArray(parsed.wins) ? parsed.wins : [],
    };
  } catch {
    return { pilotedDeckIds: [], wins: [] };
  }
}

export function saveClanceyLog(state: ClanceyLogState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLANCEY_LOG_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

interface PlayerTracker {
  id: number;
  name: string;
  deckId: string;
  life: number;
  poison: number;
  monarch: boolean;
  initiative: boolean;
}

interface TabletopScoreboardProps {
  decks: UnifiedBattleBoxDeck[];
  allDecks: UnifiedBattleBoxDeck[];
  selectedDeck?: UnifiedBattleBoxDeck | null;
  clanceyLog: ClanceyLogState;
  onClanceyLogChange: (next: ClanceyLogState) => void;
}

function createInitialPlayers(decks: UnifiedBattleBoxDeck[]): PlayerTracker[] {
  return [1, 2, 3, 4].map((num, idx) => ({
    id: num,
    name: num === 1 ? "Pod Member" : `Player ${num}`,
    deckId: decks[idx]?.id ?? "",
    life: 20,
    poison: 0,
    monarch: false,
    initiative: false,
  }));
}

export function TabletopScoreboard({
  decks,
  allDecks,
  selectedDeck,
  clanceyLog,
  onClanceyLogChange,
}: TabletopScoreboardProps) {
  const [open, setOpen] = useState(false);
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(2);
  const [players, setPlayers] = useState<PlayerTracker[]>(() =>
    createInitialPlayers(decks)
  );

  const defaultWinDeckId = selectedDeck?.id ?? decks[0]?.id ?? allDecks[0]?.id ?? "";
  const [winDeckId, setWinDeckId] = useState<string>(defaultWinDeckId);
  const [winPilot, setWinPilot] = useState("Pod Member");
  const [cardOfTheNight, setCardOfTheNight] = useState("");
  const [winNotes, setWinNotes] = useState("");

  const activePlayers = players.slice(0, playerCount);

  const deckOptions = useMemo(() => {
    const map = new Map<string, UnifiedBattleBoxDeck>();
    for (const d of decks) map.set(d.id, d);
    for (const d of allDecks) {
      if (!map.has(d.id)) map.set(d.id, d);
    }
    return Array.from(map.values());
  }, [decks, allDecks]);

  const targetDeck = selectedDeck ?? decks[0] ?? null;
  const targetPiloted = targetDeck
    ? clanceyLog.pilotedDeckIds.includes(targetDeck.id)
    : false;

  function adjustLife(playerId: number, delta: number) {
    setPlayers((prev) =>
      prev.map((p) => (p.id === playerId ? { ...p, life: p.life + delta } : p))
    );
  }

  function adjustPoison(playerId: number, delta: number) {
    setPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId ? { ...p, poison: Math.max(0, p.poison + delta) } : p
      )
    );
  }

  function toggleMonarch(playerId: number) {
    setPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId ? { ...p, monarch: !p.monarch } : { ...p, monarch: false }
      )
    );
  }

  function toggleInitiative(playerId: number) {
    setPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId
          ? { ...p, initiative: !p.initiative }
          : { ...p, initiative: false }
      )
    );
  }

  function updatePlayerField(
    playerId: number,
    patch: Partial<Pick<PlayerTracker, "name" | "deckId">>
  ) {
    setPlayers((prev) =>
      prev.map((p) => (p.id === playerId ? { ...p, ...patch } : p))
    );
  }

  function resetTable() {
    setPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        life: 20,
        poison: 0,
        monarch: false,
        initiative: false,
      }))
    );
  }

  function togglePilotedByClancey(deckId: string) {
    if (!deckId) return;
    const exists = clanceyLog.pilotedDeckIds.includes(deckId);
    const nextIds = exists
      ? clanceyLog.pilotedDeckIds.filter((id) => id !== deckId)
      : [...clanceyLog.pilotedDeckIds, deckId];
    onClanceyLogChange({
      ...clanceyLog,
      pilotedDeckIds: nextIds,
    });
  }

  function handleLogWin(e: React.FormEvent) {
    e.preventDefault();
    const chosenId = winDeckId || defaultWinDeckId;
    const chosenDeck = deckOptions.find((d) => d.id === chosenId);
    if (!chosenDeck) return;

    const entry: GameNightWinEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateIso: new Date().toISOString().slice(0, 10),
      deckId: chosenDeck.id,
      deckTitle: chosenDeck.title,
      pilot: winPilot.trim() || "Pod Member",
      cardOfTheNight: cardOfTheNight.trim() || chosenDeck.leadCardName,
      notes: winNotes.trim() || undefined,
    };

    const nextPiloted = clanceyLog.pilotedDeckIds.includes(chosenDeck.id)
      ? clanceyLog.pilotedDeckIds
      : [...clanceyLog.pilotedDeckIds, chosenDeck.id];

    onClanceyLogChange({
      pilotedDeckIds: nextPiloted,
      wins: [entry, ...clanceyLog.wins],
    });
    setCardOfTheNight("");
    setWinNotes("");
  }

  function removeWin(entryId: string) {
    onClanceyLogChange({
      ...clanceyLog,
      wins: clanceyLog.wins.filter((w) => w.id !== entryId),
    });
  }

  return (
    <section
      aria-label="Tabletop Scoreboard and Game Night Logger"
      className="mt-4 border border-border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex flex-1 items-center justify-between gap-3 text-left"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <span className="font-mono text-xs font-black uppercase tracking-wider">
              Tabletop Scoreboard &amp; Game Night Logger
            </span>
            <span className="border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
              {playerCount}P · {clanceyLog.pilotedDeckIds.length} Piloted ·{" "}
              {clanceyLog.wins.length} Wins Logged
            </span>
          </div>
          {open ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {targetDeck && (
          <button
            type="button"
            onClick={() => togglePilotedByClancey(targetDeck.id)}
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-black uppercase transition-colors ${
              targetPiloted
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:border-primary"
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            {targetPiloted
              ? `Piloted by Clancey: ${targetDeck.title}`
              : `Mark "${targetDeck.title}" Piloted by Clancey`}
          </button>
        )}
      </div>

      {open && (
        <div className="space-y-4 border-t border-border p-4">
          {/* Controls bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] font-black uppercase text-muted-foreground">
                Players:
              </span>
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  aria-pressed={playerCount === count}
                  onClick={() => setPlayerCount(count)}
                  className={`border px-2.5 py-1 font-mono text-[10px] font-black uppercase ${
                    playerCount === count
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background hover:border-primary"
                  }`}
                >
                  {count} Players
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetTable}
              className="inline-flex items-center gap-1.5 border border-border bg-background px-2.5 py-1 font-mono text-[10px] font-black uppercase hover:border-primary"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Life &amp; Badges
            </button>
          </div>

          {/* Player Life / Poison / Monarch / Initiative Grid */}
          <div
            className={`grid gap-3 ${
              playerCount === 2
                ? "sm:grid-cols-2"
                : playerCount === 3
                ? "sm:grid-cols-3"
                : "sm:grid-cols-2 xl:grid-cols-4"
            }`}
          >
            {activePlayers.map((player) => (
              <div
                key={player.id}
                className="flex flex-col justify-between border border-border bg-background p-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={player.name}
                      onChange={(e) =>
                        updatePlayerField(player.id, { name: e.target.value })
                      }
                      aria-label={`Player ${player.id} name`}
                      className="w-full border-b border-border bg-transparent pb-0.5 font-mono text-xs font-black outline-none focus:border-primary"
                    />
                  </div>
                  <select
                    value={player.deckId}
                    onChange={(e) =>
                      updatePlayerField(player.id, { deckId: e.target.value })
                    }
                    aria-label={`Player ${player.id} deck`}
                    className="w-full border border-border bg-card px-2 py-1 text-[11px] outline-none focus:border-primary"
                  >
                    <option value="">Select deck…</option>
                    {deckOptions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} ({d.colorIdentity})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Life Total */}
                <div className="my-3 flex items-center justify-between gap-1 border border-border bg-card px-2 py-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustLife(player.id, -5)}
                      className="border border-border px-2 py-1 font-mono text-xs font-black hover:border-primary"
                    >
                      -5
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustLife(player.id, -1)}
                      className="border border-border px-2.5 py-1 font-mono text-xs font-black hover:border-primary"
                    >
                      -1
                    </button>
                  </div>
                  <span
                    className={`font-mono text-2xl font-black tabular-nums ${
                      player.life <= 5 ? "text-destructive" : "text-foreground"
                    }`}
                  >
                    {player.life}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustLife(player.id, 1)}
                      className="border border-border px-2.5 py-1 font-mono text-xs font-black hover:border-primary"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustLife(player.id, 5)}
                      className="border border-border px-2 py-1 font-mono text-xs font-black hover:border-primary"
                    >
                      +5
                    </button>
                  </div>
                </div>

                {/* Poison, Monarch, Initiative */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 border border-border bg-card px-2 py-1">
                    <Skull className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-mono text-[10px] font-bold">
                      {player.poison}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustPoison(player.id, -1)}
                      aria-label={`Decrease poison for ${player.name}`}
                      className="px-1 font-mono text-xs font-black hover:text-primary"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustPoison(player.id, 1)}
                      aria-label={`Increase poison for ${player.name}`}
                      className="px-1 font-mono text-xs font-black hover:text-primary"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-pressed={player.monarch}
                    onClick={() => toggleMonarch(player.id)}
                    className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-black uppercase ${
                      player.monarch
                        ? "border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-300"
                        : "border-border bg-card text-muted-foreground hover:border-primary"
                    }`}
                  >
                    <Crown className="h-3 w-3" /> Monarch
                  </button>

                  <button
                    type="button"
                    aria-pressed={player.initiative}
                    onClick={() => toggleInitiative(player.id)}
                    className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[10px] font-black uppercase ${
                      player.initiative
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-card text-muted-foreground hover:border-primary"
                    }`}
                  >
                    <Compass className="h-3 w-3" /> Initiative
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Game Night Win & Card of the Night Logger */}
          <form
            onSubmit={handleLogWin}
            className="grid gap-3 border border-border bg-background p-3 md:grid-cols-[1.2fr_0.8fr_1fr_1fr_auto]"
          >
            <label className="flex flex-col gap-1 text-[10px] font-black uppercase text-muted-foreground">
              Winning Deck
              <select
                value={winDeckId}
                onChange={(e) => setWinDeckId(e.target.value)}
                className="min-h-9 border border-border bg-card px-2 text-xs font-normal text-foreground outline-none focus:border-primary"
              >
                {deckOptions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-black uppercase text-muted-foreground">
              Pilot
              <input
                type="text"
                value={winPilot}
                onChange={(e) => setWinPilot(e.target.value)}
                placeholder="Pod Member"
                className="min-h-9 border border-border bg-card px-2 text-xs font-normal text-foreground outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-black uppercase text-muted-foreground">
              Card of the Night
              <input
                type="text"
                value={cardOfTheNight}
                onChange={(e) => setCardOfTheNight(e.target.value)}
                placeholder="e.g. Gray Merchant of Asphodel"
                className="min-h-9 border border-border bg-card px-2 text-xs font-normal text-foreground outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-1 text-[10px] font-black uppercase text-muted-foreground">
              Moment / Notes
              <input
                type="text"
                value={winNotes}
                onChange={(e) => setWinNotes(e.target.value)}
                placeholder="Turn 6 topdeck..."
                className="min-h-9 border border-border bg-card px-2 text-xs font-normal text-foreground outline-none focus:border-primary"
              />
            </label>

            <div className="flex items-end">
              <button
                type="submit"
                className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 border border-primary bg-primary px-3 py-1.5 font-mono text-[10px] font-black uppercase text-primary-foreground hover:opacity-90"
              >
                <Trophy className="h-3.5 w-3.5" /> Log Game Night Win
              </button>
            </div>
          </form>

          {/* Recent Game Night Log */}
          {clanceyLog.wins.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Game Night History ({clanceyLog.wins.length})
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {clanceyLog.wins.slice(0, 6).map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-2 border border-border bg-background px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold">
                        <span className="text-primary">{entry.pilot}</span> won with{" "}
                        <span>{entry.deckTitle}</span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Sparkles className="h-3 w-3 text-primary" />
                        Card of the Night:{" "}
                        <strong className="text-foreground">
                          {entry.cardOfTheNight}
                        </strong>{" "}
                        · {entry.dateIso}
                      </p>
                      {entry.notes && (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWin(entry.id)}
                      aria-label={`Delete log entry for ${entry.deckTitle}`}
                      className="p-1 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default TabletopScoreboard;
