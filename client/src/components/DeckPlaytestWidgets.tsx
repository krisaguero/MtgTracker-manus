import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Printer, RotateCcw, Shuffle, X } from "lucide-react";

function shuffleDeck(deck: string[]): string[] {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function DeckPlaytestWidgets({
  deckTitle,
  cards,
  makesItHumCount,
}: {
  deckTitle: string;
  cards: Array<{ name: string; quantity: number }>;
  makesItHumCount?: number;
}) {
  const flatCards = useMemo(() => {
    const list: string[] = [];
    for (const card of cards) {
      const qty = Math.max(0, Math.floor(card.quantity || 0));
      for (let i = 0; i < qty; i++) {
        list.push(card.name);
      }
    }
    return list;
  }, [cards]);

  const [hand, setHand] = useState<string[]>([]);
  const [mulligans, setMulligans] = useState<number>(0);

  const handleDeal = () => {
    setHand(shuffleDeck(flatCards).slice(0, 7));
    setMulligans(0);
  };

  const handleMulligan = () => {
    setHand(shuffleDeck(flatCards).slice(0, 7));
    setMulligans((prev) => prev + 1);
  };

  const handleClear = () => {
    setHand([]);
    setMulligans(0);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      aria-label={`Playtest workbench for ${deckTitle}`}
      className="bg-card border-2 border-border p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
          <div>
            <span className="text-muted-foreground">Total Cards: </span>
            <span className="font-bold">{flatCards.length}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Unique Slots: </span>
            <span className="font-bold">{cards.length}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Makes it hum Engine Picks: </span>
            <span className="font-bold">{makesItHumCount ?? 0}</span>
          </div>
          {hand.length > 0 && (
            <div>
              <span className="text-muted-foreground">Mulligans: </span>
              <span className="font-bold">{mulligans}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleDeal}
            disabled={flatCards.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 border-2 border-primary bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Deal 7
          </button>
          <button
            type="button"
            onClick={handleMulligan}
            disabled={flatCards.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Mulligan
          </button>
          {hand.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold text-muted-foreground hover:border-primary hover:text-primary"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-3 text-xs font-semibold hover:border-primary hover:text-primary"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print Pull-List
          </button>
        </div>
      </div>

      {hand.length > 0 && (
        <div className="mt-3 border-t border-border pt-3 print:hidden">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Opening Hand ({hand.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {hand.map((name, idx) => (
              <Link
                key={`${name}-${idx}`}
                href={`/card/${encodeURIComponent(name)}`}
                className="inline-flex items-center border border-border bg-background px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary"
              >
                {name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
