import React, { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Printer,
  RotateCcw,
  Sparkles,
  Swords,
} from "lucide-react";
import {
  PERIOD_BATTLE_BOXES,
  type MtgColor,
  type PeriodBattleBox,
  type PeriodBattleBoxDeck,
  type PeriodDeckCard,
} from "@/data/periodBattleBoxes";
import { DeckPlaytestWidgets } from "@/components/DeckPlaytestWidgets";

const BASIC_LANDS = new Set([
  "Plains",
  "Island",
  "Swamp",
  "Mountain",
  "Forest",
]);

const COLOR_STYLES: Record<MtgColor, { bg: string; label: string }> = {
  W: { bg: "#c8b879", label: "W" },
  U: { bg: "#4e81b6", label: "U" },
  B: { bg: "#52506d", label: "B" },
  R: { bg: "#b95542", label: "R" },
  G: { bg: "#56836b", label: "G" },
};

const COLOR_NAMES: Record<MtgColor, string> = {
  W: "White",
  U: "Blue",
  B: "Black",
  R: "Red",
  G: "Green",
};

function colorGradient(colors: MtgColor[]): string {
  if (colors.length === 0) return "linear-gradient(135deg, #4b5563, #1f2937)";
  if (colors.length === 1) {
    const c = COLOR_STYLES[colors[0]].bg;
    return `linear-gradient(135deg, ${c}, #18181b)`;
  }
  const stops = colors.map((c) => COLOR_STYLES[c].bg).join(", ");
  return `linear-gradient(135deg, ${stops})`;
}

function loadPullState(deckId: string): Record<string, boolean> {
  if (typeof window === "undefined" || !deckId) return {};
  try {
    const raw = window.localStorage.getItem(`mtgtracker-pull-${deckId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function savePullState(deckId: string, state: Record<string, boolean>): void {
  if (typeof window === "undefined" || !deckId) return;
  try {
    window.localStorage.setItem(
      `mtgtracker-pull-${deckId}`,
      JSON.stringify(state)
    );
  } catch {
    // ignore storage errors
  }
}

type EraVibeFilter = "all" | "old-school" | "modern" | "weird" | "clancey-remote";

const ERA_VIBE_FILTERS: { id: EraVibeFilter; label: string }[] = [
  { id: "all", label: "All Boxes" },
  { id: "old-school", label: "Old-School" },
  { id: "modern", label: "Modern" },
  { id: "weird", label: "Weird & Off-Kilter" },
  { id: "clancey-remote", label: "Clancey Remote" },
];

function matchesEraFilter(box: PeriodBattleBox, filter: EraVibeFilter): boolean {
  if (filter === "all") return true;
  if (filter === "old-school") return box.id === "invasion-block";
  if (filter === "modern") {
    return [
      "khans-of-tarkir",
      "magic-origins",
      "masters-25",
      "wilds-of-eldraine",
    ].includes(box.id);
  }
  if (filter === "weird") return box.id === "jank-tank-time-warp";
  if (filter === "clancey-remote") return box.id === "clancey-remote-duel-box";
  return true;
}

export function PeriodBattleBoxSection() {
  const [eraFilter, setEraFilter] = useState<EraVibeFilter>("all");
  const filteredBoxes = useMemo(
    () => PERIOD_BATTLE_BOXES.filter((box) => matchesEraFilter(box, eraFilter)),
    [eraFilter]
  );
  const [copiedRemoteKit, setCopiedRemoteKit] = useState(false);
  const [remoteAnnouncement, setRemoteAnnouncement] = useState("");
  const [activeBoxId, setActiveBoxId] = useState<string>(
    PERIOD_BATTLE_BOXES[0]?.id ?? ""
  );

  const handleSelectEraFilter = (nextFilter: EraVibeFilter) => {
    setEraFilter(nextFilter);
    const nextBoxes = PERIOD_BATTLE_BOXES.filter((box) =>
      matchesEraFilter(box, nextFilter)
    );
    if (nextBoxes.length > 0 && !nextBoxes.some((b) => b.id === activeBoxId)) {
      setActiveBoxId(nextBoxes[0].id);
      setActiveDeckId(nextBoxes[0].decks[0]?.id ?? "");
    }
  };

  const activeBox = useMemo(
    () =>
      PERIOD_BATTLE_BOXES.find((b) => b.id === activeBoxId) ??
      PERIOD_BATTLE_BOXES[0],
    [activeBoxId]
  );

  const [activeDeckId, setActiveDeckId] = useState<string>(
    PERIOD_BATTLE_BOXES[0]?.decks[0]?.id ?? ""
  );
  const activeDeck = useMemo(
    () =>
      activeBox?.decks.find((d) => d.id === activeDeckId) ??
      activeBox?.decks[0],
    [activeBox, activeDeckId]
  );

  const [checkedCards, setCheckedCards] = useState<Record<string, boolean>>(
    () => loadPullState(activeDeck?.id ?? "")
  );
  const [showPullSheet, setShowPullSheet] = useState(false); const [showRareSeasoning, setShowRareSeasoning] = useState(false);
  const [showRpgSupercharge, setShowRpgSupercharge] = useState(false);

  useEffect(() => {
    if (activeDeck?.id) {
      setCheckedCards(loadPullState(activeDeck.id));
    }
  }, [activeDeck?.id]);

  const handleSelectBox = (box: PeriodBattleBox) => {
    setActiveBoxId(box.id);
    setActiveDeckId(box.decks[0]?.id ?? "");
  };

  const toggleCard = (cardName: string) => {
    if (!activeDeck) return;
    setCheckedCards((prev) => {
      const next = { ...prev, [cardName]: !prev[cardName] };
      savePullState(activeDeck.id, next);
      return next;
    });
  };

  const resetChecklist = () => {
    if (!activeDeck) return;
    setCheckedCards({});
    savePullState(activeDeck.id, {});
  };

  const handleDownloadDeckTxt = (deck: PeriodBattleBoxDeck) => {
    const lines = deck.cards.map((c) => `${c.count} ${c.name}`).join("\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${deck.id}-pull-sheet.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxt = () => {
    if (!activeDeck) return;
    handleDownloadDeckTxt(activeDeck);
  };

  const handleExploreDeck = (deckId: string) => { setShowPullSheet(true);
    setActiveDeckId(deckId);
    if (typeof document !== "undefined") {
      document
        .getElementById("period-pull-sheet")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleCopyRemoteKit = async () => {
    if (!activeBox) return;
    const deckSections = activeBox.decks
      .map((deck) => {
        const cardLines = deck.cards
          .map((c) => `${c.count} ${c.name}`)
          .join("\n");
        return `=== ${deck.name} (${deck.colorIdentity} · ${deck.rpgClass}) ===\n${cardLines}`;
      })
      .join("\n\n");
    const rulesText = [
      "--- QUICK REMOTE & BULK-PLAY RULES ---",
      "• SpellTable Webcam Duels: Pull matching 60-card lists from your mailer box, aim overhead camera, and track life/poison in SpellTable.",
      "• Type 4 (Infinite Mana): Use the same stack with infinite mana of all colors, max 1 spell cast per turn (cycling/activated abilities unlimited).",
      "• Pai Gow Magic: Deal 15 random non-land cards face-down, split into 5 three-card piles, infinite mana, 5 starting life, best-of-5 micro-hands.",
    ].join("\n");
    const kitText = `${activeBox.title} (${activeBox.drawerId})\nSets: ${activeBox.sets.join(", ")}\n\n${deckSections}\n\n${rulesText}`;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(kitText);
      }
      setCopiedRemoteKit(true);
      setRemoteAnnouncement("Copied Remote Kit!");
      setTimeout(() => setCopiedRemoteKit(false), 2500);
    } catch {
      setCopiedRemoteKit(true);
      setRemoteAnnouncement("Copied Remote Kit!");
      setTimeout(() => setCopiedRemoteKit(false), 2500);
    }
  };

  const standoutPulls = useMemo(() => {
    if (!activeBox) return [];
    const seen = new Set<string>();
    const pulls: string[] = [];
    for (const deck of activeBox.decks) {
      for (const card of deck.cards) {
        if (!BASIC_LANDS.has(card.name) && !seen.has(card.name)) {
          seen.add(card.name);
          pulls.push(card.name);
          if (pulls.length >= 12) return pulls;
        }
      }
    }
    return pulls;
  }, [activeBox]);

  if (!activeBox || !activeDeck) return null;

  const totalCards = activeDeck.cards.reduce((sum, c) => sum + c.count, 0);
  const pulledCards = activeDeck.cards.reduce(
    (sum, c) => sum + (checkedCards[c.name] ? c.count : 0),
    0
  );
  const spellCards = activeDeck.cards.filter((c) => c.role === "spell");
  const landCards = activeDeck.cards.filter((c) => c.role === "land");

  const playtestCards = activeDeck.cards.map((c) => ({
    name: c.name,
    quantity: c.count,
  }));

  const renderCardRow = (card: PeriodDeckCard) => {
    const isChecked = Boolean(checkedCards[card.name]);
    return (
      <li
        key={card.name}
        className={`flex items-center justify-between gap-2 border px-3 py-2 text-xs transition-colors ${
          isChecked
            ? "border-emerald-600/40 bg-emerald-500/10 text-muted-foreground"
            : "border-border bg-background"
        }`}
      >
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={isChecked}
            onChange={() => toggleCard(card.name)}
            className="h-4 w-4 shrink-0 accent-primary"
          />
          <span className="font-mono font-bold text-primary">{card.count}x</span>
          <Link
            href={`/card/${encodeURIComponent(card.name)}`}
            onClick={(e) => e.stopPropagation()}
            className={`truncate font-medium hover:text-primary hover:underline ${
              isChecked ? "line-through" : ""
            }`}
          >
            {card.name}
          </Link>
        </label>
        {isChecked && (
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        )}
      </li>
    );
  };

  return (
    <section
      id="period-battle-boxes"
      className="scroll-mt-20 border-2 border-border bg-card p-4 sm:p-6"
    >
      <div className="border-b border-border pb-4">
        <p className="font-mono text-xs font-black uppercase tracking-widest text-primary">
          Period Battle Box &amp; Pull-Sheet Workbench
        </p>
        <h2 className="mt-2 text-3xl font-black">
          5 Era Boxes · 60-Card Pull Sheets &amp; Goldfish Bench
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Select a period booster box drawer, check off cards as you pull them
          from your collection, export or print your pull sheet, and goldfish
          each 60-card list immediately.
        </p>
      </div>

      {/* Era & Vibe Filter Bar */}
      <div
        className="mt-5 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter Battle Boxes by Era and Vibe"
      >
        {ERA_VIBE_FILTERS.map((filter) => {
          const isSelected = eraFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleSelectEraFilter(filter.id)}
              className={`border px-3 py-1.5 font-mono text-[11px] font-black uppercase tracking-wider transition-colors ${
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-primary hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {/* Box Selector Tabs */}
      <div
        className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
        role="tablist"
        aria-label="Period Battle Boxes"
      >
        {filteredBoxes.map((box) => {
          const isActive = box.id === activeBox.id;
          return (
            <button
              key={box.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectBox(box)}
              className={`flex flex-col items-start justify-between gap-2 border-2 p-3 text-left transition-colors ${
                isActive
                  ? "border-primary bg-primary/10"
                  : "border-border bg-background hover:border-primary/60"
              }`}
            >
              <span className="border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-primary">
                {box.drawerId}
              </span>
              <span className="text-xs font-black leading-4">{box.title}</span>
              <div className="flex flex-wrap gap-1">
                {box.sets.map((setCode) => (
                  <span
                    key={setCode}
                    className="border border-border bg-card px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-muted-foreground"
                  >
                    {setCode}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Booster Box Memory Card */}
      <div className="mt-5 border border-border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
            Booster Box Memory · {activeBox.drawerId}
          </p>
          <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">
            {activeBox.decks.length} 60-Card Decks
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyRemoteKit}
              className="inline-flex items-center gap-1.5 border border-primary/50 bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground"
            >
              {copiedRemoteKit ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied Remote Kit!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy Remote Kit for Clancey
                </>
              )}
            </button>
            <span className="sr-only" aria-live="polite">
              {remoteAnnouncement}
            </span>
          </div>
        </div>
        <h3 className="mt-1 text-lg font-black">{activeBox.title}</h3>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          {activeBox.boosterMemory}
        </p>
        {standoutPulls.length > 0 && (
          <div className="mt-3 border-t border-border pt-3">
            <p className="font-mono text-[9px] font-black uppercase tracking-widest text-muted-foreground">
              Standout Pulls &amp; Duplicate Fuel
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {standoutPulls.map((name) => (
                <Link
                  key={name}
                  href={`/card/${encodeURIComponent(name)}`}
                  className="border border-border bg-card px-2 py-1 font-mono text-[10px] font-bold hover:border-primary hover:text-primary"
                >
                  {name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Period Battle Box Deck Cards (Goblin Cavalcade Layout) */}
      <div
        className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        role="region"
        aria-label="Decks in active Period Battle Box"
      >
        {activeBox.decks.map((deck, deckIndex) => {
          const isActive = deck.id === activeDeck.id;
          const deckSpells = deck.cards.filter((c) => c.role === "spell");
          const nonlandCount = deckSpells.reduce((sum, c) => sum + c.count, 0);
          const landCount = deck.cards
            .filter((c) => c.role === "land")
            .reduce((sum, c) => sum + c.count, 0);
          const totalDeckCards = nonlandCount + landCount;
          const leadCardName =
            deckSpells[0]?.name ?? deck.cards[0]?.name ?? deck.name;
          const artUrl = `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(
            leadCardName
          )}&format=image&version=art_crop`;
          const engineCards = deckSpells.slice(0, 3);

          return (
            <article
              key={deck.id}
              className={`flex flex-col border-2 bg-card shadow-sm transition-colors ${
                isActive
                  ? "border-primary ring-2 ring-primary/25"
                  : "border-border"
              }`}
            >
              <div
                className="relative min-h-[220px] overflow-hidden p-4 text-white"
                aria-label="Featured card artwork"
                style={{ background: colorGradient(deck.colors) }}
              >
                <img
                  src={artUrl}
                  alt={`${leadCardName} — representative deck artwork`}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex h-full min-h-[188px] flex-col justify-between gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="border border-white/50 bg-black/20 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest">
                        Deck #{deckIndex + 1}
                      </span>
                      <span className="border border-white/50 bg-black/20 px-2 py-1 font-mono text-[9px] font-black uppercase tracking-widest">
                        {deck.rpgClass}
                      </span>
                    </div>
                    <div
                      className="flex gap-1"
                      aria-label={`Colors: ${deck.colors
                        .map((color) => COLOR_NAMES[color])
                        .join(", ") || "Colorless"}`}
                    >
                      {deck.colors.length === 0 ? (
                        <span
                          title="Colorless"
                          className="grid h-5 w-5 place-items-center rounded-full border border-white/60 bg-black/30 text-[9px] font-black"
                        >
                          C
                        </span>
                      ) : (
                        deck.colors.map((color) => (
                          <span
                            key={color}
                            title={COLOR_NAMES[color]}
                            className="grid h-5 w-5 place-items-center rounded-full border border-white/60 bg-black/30 text-[9px] font-black"
                          >
                            {color}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-white/75">
                      {activeBox.drawerId} · {activeBox.sets.join(" / ")}
                    </p>
                    <h3 className="mt-1 max-w-[90%] text-xl font-black leading-tight">
                      <button
                        type="button"
                        onClick={() => handleExploreDeck(deck.id)}
                        className="text-left underline-offset-4 hover:underline"
                      >
                        {deck.name}
                      </button>
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-white/80">
                      {deck.colorIdentity} · {totalDeckCards}-Card Period Box
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <p className="min-h-12 text-xs leading-5 text-muted-foreground">
                  {deck.rpgSupercharge}
                </p>
                <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
                  Representative artwork only · © Wizards of the Coast. Not a
                  printing or ownership claim.
                </p>

                <div
                  className="mt-4"
                  aria-label={`${nonlandCount} nonland cards and ${landCount} lands`}
                >
                  <div
                    className="flex h-3 overflow-hidden rounded-sm border border-border"
                    title={`${nonlandCount} nonland cards / ${landCount} lands`}
                  >
                    <span
                      className="bg-primary"
                      style={{
                        width: `${
                          (nonlandCount / Math.max(totalDeckCards, 1)) * 100
                        }%`,
                      }}
                    />
                    <span
                      className="bg-muted-foreground/45"
                      style={{
                        width: `${
                          (landCount / Math.max(totalDeckCards, 1)) * 100
                        }%`,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between font-mono text-[9px] font-bold uppercase tracking-wide text-muted-foreground">
                    <span>{nonlandCount} nonlands</span>
                    <span>{landCount} lands</span>
                    <span>{totalDeckCards} cards</span>
                  </div>
                </div>

                <div className="mt-4 border-t border-border pt-3">
                  <p className="font-mono text-[9px] font-black uppercase tracking-widest text-primary">
                    Makes it hum · engine cards
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {engineCards.map((engine) => (
                      <li key={engine.name} className="text-xs leading-5">
                        <Link
                          href={`/card/${encodeURIComponent(engine.name)}`}
                          className="font-bold hover:text-primary hover:underline"
                        >
                          {engine.name}
                        </Link>
                        <span className="text-muted-foreground">
                          {" "}
                          — {engine.count}x core spell
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="border border-border px-2 py-1 font-mono text-[9px] font-bold uppercase text-muted-foreground">
                    {deck.cards.length} card lines
                  </span>
                </div>

                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleExploreDeck(deck.id)}
                  className="mt-4 inline-flex min-h-11 items-center justify-between gap-2 border-2 border-primary bg-primary px-3 py-3 font-mono text-[10px] font-black uppercase tracking-wide text-primary-foreground hover:opacity-90"
                >
                  Explore deck &amp; strategy{" "}
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDeckTxt(deck)}
                  className="mt-2 inline-flex min-h-11 items-center gap-2 border border-border px-3 py-2 font-mono text-[9px] font-black uppercase hover:border-primary"
                >
                  <Download className="h-3.5 w-3.5" /> Download this list
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Interactive Pull-Sheet Checklist */}
      <div
        id="period-pull-sheet"
        className="mt-5 scroll-mt-20 border-2 border-border bg-background p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">
              Interactive Pull-Sheet Checklist
            </p>
            {showPullSheet && <h3 className="mt-1 text-xl font-black">{activeDeck.name}</h3>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-expanded={showPullSheet} onClick={() => setShowPullSheet((v) => !v)} className="inline-flex items-center gap-1.5 border border-border bg-card px-2.5 py-1.5 font-mono text-[10px] font-black uppercase hover:border-primary">{showPullSheet ? (<><ChevronUp className="h-3.5 w-3.5" /> Collapse Pull Sheet</>) : (<><ChevronDown className="h-3.5 w-3.5" /> Expand Pull Sheet</>)}</button> <span className="border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-black text-primary">
              {pulledCards} / {totalCards} Pulled
            </span>
            <button
              type="button"
              onClick={resetChecklist}
              className="inline-flex items-center gap-1.5 border border-border bg-card px-2.5 py-1.5 font-mono text-[10px] font-black uppercase hover:border-primary"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 border border-border bg-card px-2.5 py-1.5 font-mono text-[10px] font-black uppercase hover:border-primary"
            >
              <Download className="h-3.5 w-3.5" /> Download .txt
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 border border-primary bg-primary px-2.5 py-1.5 font-mono text-[10px] font-black uppercase text-primary-foreground hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5" /> Print Pull Sheet
            </button>
          </div>
        </div>

        <div className={showPullSheet ? "mt-4 grid gap-4 md:grid-cols-2" : "hidden"}>
          <div>
            <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Spells ({spellCards.reduce((s, c) => s + c.count, 0)})
            </p>
            <ul className="space-y-1.5">{spellCards.map(renderCardRow)}</ul>
          </div>
          <div>
            <p className="mb-2 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Lands ({landCards.reduce((s, c) => s + c.count, 0)})
            </p>
            <ul className="space-y-1.5">{landCards.map(renderCardRow)}</ul>
          </div>
        </div>
      </div>

      {/* Toggleable Upgrade Panels */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="border border-border bg-background">
          <button
            type="button"
            aria-expanded={showRareSeasoning}
            onClick={() => setShowRareSeasoning((v) => !v)}
            className="flex w-full items-center justify-between gap-2 p-3 text-left hover:bg-card"
          >
            <span className="inline-flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wide text-primary">
              <Sparkles className="h-4 w-4" /> Season With Your Rares
            </span>
            {showRareSeasoning ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          {showRareSeasoning && (
            <div className="space-y-2 border-t border-border p-3 text-xs leading-5">
              <p>
                <strong>Deck Seasoning:</strong> {activeDeck.rareSeasoning}
              </p>
              <p className="text-muted-foreground">
                <strong>Box Binder Note:</strong> {activeBox.rareSeasoning}
              </p>
            </div>
          )}
        </div>

        <div className="border border-border bg-background">
          <button
            type="button"
            aria-expanded={showRpgSupercharge}
            onClick={() => setShowRpgSupercharge((v) => !v)}
            className="flex w-full items-center justify-between gap-2 p-3 text-left hover:bg-card"
          >
            <span className="inline-flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wide text-primary">
              <Swords className="h-4 w-4" /> Adjacent Standard RPG Supercharge
              (Makes It Hum)
            </span>
            {showRpgSupercharge ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          {showRpgSupercharge && (
            <div className="border-t border-border p-3 text-xs leading-5">
              <p>{activeDeck.rpgSupercharge}</p>
            </div>
          )}
        </div>
      </div>

      {/* Competes Against (Stylistic Rivals) */}
      {activeDeck.rivalDecks.length > 0 && (
        <div className="mt-5 border border-border bg-background p-3">
          <p className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
            Competes Against (Stylistic Rivals)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {activeDeck.rivalDecks.map((rival) => (
              <Link
                key={`${rival.path}-${rival.label}`}
                href={rival.path}
                className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold text-primary hover:bg-primary hover:text-primary-foreground"
              >
                <Swords className="h-3.5 w-3.5" />
                {rival.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Goldfish / Playtest Workbench */}
      <div className="mt-5">
        <DeckPlaytestWidgets
          deckTitle={activeDeck.name}
          deckSlug={activeDeck.id}
          cards={playtestCards}
          format="60-Card Period Box"
          colors={activeDeck.colorIdentity}
        />
      </div>
    </section>
  );
}

export default PeriodBattleBoxSection;
