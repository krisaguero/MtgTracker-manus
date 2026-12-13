import React, { useState } from "react";
import { ChevronDown, ChevronUp, Grid3X3, Printer, Scissors } from "lucide-react";
import type { UnifiedBattleBoxDeck } from "@/lib/unifiedBattleBox";

interface BattleBoxPrintKitProps {
  decks: UnifiedBattleBoxDeck[];
  contextLabel: string;
}

type PrintKitMode = "dividers" | "pull-sheet";

export function BattleBoxPrintKit({
  decks,
  contextLabel,
}: BattleBoxPrintKitProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PrintKitMode>("dividers");

  function handlePrint() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    document.body.classList.add("print-battle-box-kit");
    const cleanup = () => {
      document.body.classList.remove("print-battle-box-kit");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  return (
    <section
      id="battle-box-print-kit"
      aria-label="Gift-Box Dividers and 9-Per-Page Pull Sheet"
      className="mt-4 border-2 border-border bg-card print:border-0 print:bg-white print:text-black"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 print:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex flex-1 items-center justify-between gap-3 text-left"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Scissors className="h-4 w-4 text-primary" />
            <span className="font-mono text-xs font-black uppercase tracking-wider">
              Gift-Box Dividers &amp; 9-Per-Page Pull Sheet
            </span>
            <span className="border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
              {decks.length} decks · {contextLabel}
            </span>
          </div>
          {open ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!open) setOpen(true);
            setTimeout(handlePrint, 60);
          }}
          disabled={decks.length === 0}
          className="inline-flex items-center gap-1.5 border-2 border-primary bg-primary px-3 py-1 font-mono text-[10px] font-black uppercase text-primary-foreground hover:opacity-90 disabled:opacity-40"
        >
          <Printer className="h-3.5 w-3.5" /> Print {mode === "dividers" ? "Dividers" : "9-Per-Page Sheet"}
        </button>
      </div>

      {open && (
        <div className="space-y-4 border-t border-border p-4 print:border-0 print:p-0">
          {/* Mode Switcher (screen only) */}
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={mode === "dividers"}
                onClick={() => setMode("dividers")}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] font-black uppercase ${
                  mode === "dividers"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:border-primary"
                }`}
              >
                <Scissors className="h-3.5 w-3.5" /> Fold-Ready Gift-Box Dividers
              </button>
              <button
                type="button"
                aria-pressed={mode === "pull-sheet"}
                onClick={() => setMode("pull-sheet")}
                className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-[10px] font-black uppercase ${
                  mode === "pull-sheet"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:border-primary"
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" /> 9-Per-Page Pull Sheet
              </button>
            </div>
            <p className="font-mono text-[10px] text-muted-foreground">
              Formatted for US Letter / A4 with cut &amp; fold guides in print view.
            </p>
          </div>

          {decks.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No decks match the current filter. Adjust filters to generate printables.
            </p>
          ) : mode === "dividers" ? (
            <div>
              <div className="mb-3 hidden items-center justify-between border-b border-black pb-1 print:flex">
                <span className="font-mono text-xs font-black uppercase">
                  MtgTracker Gift-Box Dividers — {contextLabel}
                </span>
                <span className="font-mono text-[10px]">
                  {decks.length} 60-Card Decks
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-3">
                {decks.map((deck) => {
                  const topEngines = deck.engines.slice(0, 3);
                  return (
                    <article
                      key={deck.id}
                      className="print-divider-card flex flex-col justify-between border-2 border-dashed border-border bg-background p-3 print:border-black print:bg-white print:text-black"
                    >
                      {/* Fold-over top tab */}
                      <div className="border-b-2 border-dotted border-border pb-2 print:border-black">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[9px] font-black uppercase tracking-widest text-muted-foreground print:text-black">
                            {deck.boxDrawerId ?? deck.eraLabel} · {deck.totalCards} Cards
                          </span>
                          <div className="flex items-center gap-1">
                            {(deck.colors.length > 0 ? deck.colors : ["C"]).map((c) => (
                              <span
                                key={c}
                                className="grid h-5 w-5 place-items-center rounded-full border border-border font-mono text-[9px] font-black print:border-black"
                              >
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                        <h4 className="mt-1 text-sm font-black leading-tight">
                          {deck.title}
                        </h4>
                        <p className="font-mono text-[10px] text-muted-foreground print:text-black">
                          {deck.archetype}
                        </p>
                      </div>

                      {/* Top 3 Makes It Hum Engines */}
                      <div className="mt-2.5 space-y-1">
                        <p className="font-mono text-[9px] font-black uppercase tracking-widest text-primary print:text-black">
                          Top Makes It Hum Engines
                        </p>
                        {topEngines.length > 0 ? (
                          <ol className="space-y-1 text-[11px] leading-snug">
                            {topEngines.map((eng, idx) => (
                              <li key={`${deck.id}-eng-${idx}`} className="flex gap-1.5">
                                <span className="font-mono text-[10px] font-black">
                                  {idx + 1}.
                                </span>
                                <span>
                                  <strong>{eng.card}</strong>
                                  {eng.reason ? ` — ${eng.reason}` : ""}
                                </span>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="text-[11px] text-muted-foreground print:text-black">
                            Lead card: <strong>{deck.leadCardName}</strong>
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-border pt-1.5 font-mono text-[9px] uppercase text-muted-foreground print:border-black print:text-black">
                        <span>{deck.nonlandCount} Spells / {deck.landCount} Lands</span>
                        <span>Fold at dotted line</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-3 hidden items-center justify-between border-b border-black pb-1 print:flex">
                <span className="font-mono text-xs font-black uppercase">
                  MtgTracker 9-Per-Page Pull Sheet — {contextLabel}
                </span>
                <span className="font-mono text-[10px]">
                  {decks.length} Decks
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
                {decks.map((deck) => (
                  <article
                    key={`pull-${deck.id}`}
                    className="print-divider-card flex flex-col justify-between border border-dashed border-border bg-background p-2.5 text-[11px] print:border-black print:bg-white print:text-black"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-mono text-[9px] font-black uppercase text-muted-foreground print:text-black">
                          {deck.boxDrawerId ?? deck.sourceLabel}
                        </span>
                        <span className="font-mono text-[9px] font-black">
                          {deck.colorIdentity || "C"}
                        </span>
                      </div>
                      <h4 className="mt-0.5 truncate text-xs font-black">
                        {deck.title}
                      </h4>
                      <p className="truncate text-[10px] text-muted-foreground print:text-black">
                        Lead: {deck.leadCardName}
                      </p>
                    </div>

                    <div className="mt-1.5 border-t border-border pt-1 print:border-black">
                      <p className="font-mono text-[9px] font-bold uppercase text-muted-foreground print:text-black">
                        Engines:
                      </p>
                      <p className="line-clamp-2 text-[10px] leading-tight">
                        {deck.engines.slice(0, 3).map((e) => e.card).join(" · ") ||
                          deck.leadCardName}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default BattleBoxPrintKit;
