import { useEffect, useMemo, useRef, useState } from "react";
import {
  calculateShelfDeckPlan,
  defaultShelfDeckCatalog,
  findShelfDeck,
  type ShelfDeckCatalog,
  type ShelfOwnedMap,
} from "@/lib/shelfDeckPlanner";

export interface ShelfDeckPlannerProps {
  /** Name-normalized (recommended) card name to count. null means ownership is unknown. */
  ownedMap: ShelfOwnedMap;
  /** Optional catalog override for tests, filtered views, or an app-provided catalog. */
  catalog?: ShelfDeckCatalog;
  initialDeckAId?: string;
  initialDeckBId?: string;
  /** Receives current unallocated needs for local comparison; never persisted or sent. */
  onUnmatchedChange?: (cards: Array<{ name: string; quantity: number }>) => void;
}

function formatCoverage(owned: number, required: number, percent: number | null, unknown: number): string {
  if (percent === null) return `${owned} confirmed / ${required} needed · ${unknown} unknown`;
  return `${owned} / ${required} confirmed (${percent}%) · ${unknown} scan-unmatched, unknown`;
}

export function ShelfDeckPlanner({ ownedMap, catalog, initialDeckAId, initialDeckBId, onUnmatchedChange }: ShelfDeckPlannerProps) {
  const decks = useMemo(() => catalog ?? defaultShelfDeckCatalog(), [catalog]);
  const firstId = decks[0]?.id ?? "";
  const [deckAId, setDeckAId] = useState(initialDeckAId && findShelfDeck(decks, initialDeckAId) ? initialDeckAId : firstId);
  const [deckBId, setDeckBId] = useState(initialDeckBId && findShelfDeck(decks, initialDeckBId) ? initialDeckBId : decks[1]?.id ?? firstId);
  const deckA = findShelfDeck(decks, deckAId) ?? decks[0];
  const deckB = findShelfDeck(decks, deckBId) ?? decks[0];
  const plan = useMemo(
    () => (deckA && deckB ? calculateShelfDeckPlan(deckA, deckB, ownedMap) : null),
    [deckA, deckB, ownedMap],
  );
  const unmatchedCards = useMemo(
    () => plan
      ? plan.cards.filter((card) => (plan.ownershipKnown ? card.remaining : card.remainingUnknown) > 0)
        .map((card) => ({ name: card.name, quantity: plan.ownershipKnown ? card.remaining : card.remainingUnknown }))
      : [],
    [plan],
  );
  const callbackRef = useRef(onUnmatchedChange);
  useEffect(() => {
    callbackRef.current = onUnmatchedChange;
  }, [onUnmatchedChange]);
  useEffect(() => {
    callbackRef.current?.(unmatchedCards);
  }, [unmatchedCards]);

  if (!deckA || !deckB || !plan) {
    return <section aria-label="My Shelf deck planner"><p>No decklists are available to compare.</p></section>;
  }

  return (
    <section id="deck-coordination" aria-label="My Shelf deck planner" className="scroll-mt-4 space-y-4 border-2 border-border bg-card p-4 text-card-foreground">
      <div>
        <h2 className="text-xl font-semibold">My Shelf · two-deck collection planner</h2>
        <p className="text-sm text-muted-foreground">Compare Battle Box lists with your saved current decks. Planning estimates only—not reservations; Deck A receives confirmed copies first, then deck B.</p>
      </div>
      {ownedMap === null ? (
        <p role="status" className="border border-amber-500/50 bg-amber-500/10 p-3 text-sm">Ownership is unknown: no snapshot was supplied. Unknown is not the same as zero confirmed copies; an incomplete scan may hide cards.</p>
      ) : (
        <p role="status" className="border border-border p-3 text-sm">Using your private snapshot in this browser. Scans may be incomplete, so unmatched cards are unknown, not confirmed missing. The planner stores or sends nothing.</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">Deck A (priority)
          <select aria-label="Deck A" value={deckA.id} onChange={(event) => setDeckAId(event.target.value)} className="border border-border bg-background p-2 font-normal">
            {decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.title}{deck.sourceLabel ? ` · ${deck.sourceLabel}` : ""}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">Deck B
          <select aria-label="Deck B" value={deckB.id} onChange={(event) => setDeckBId(event.target.value)} className="border border-border bg-background p-2 font-normal">
            {decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.title}{deck.sourceLabel ? ` · ${deck.sourceLabel}` : ""}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-3 md:grid-cols-2" aria-label="Deck coverage">
        <div className="border border-border p-3"><strong>Deck A</strong><div>{formatCoverage(plan.deckA.owned, plan.deckA.required, plan.deckA.coveragePercent, plan.deckA.unknown)}</div></div>
        <div className="border border-border p-3"><strong>Deck B</strong><div>{formatCoverage(plan.deckB.owned, plan.deckB.required, plan.deckB.coveragePercent, plan.deckB.unknown)}</div></div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm"><caption className="sr-only">Combined card needs and deterministic allocation</caption><thead><tr className="border-b border-border"><th className="p-2">Card</th><th className="p-2">A need / confirmed</th><th className="p-2">B need / confirmed</th><th className="p-2">Scan-unmatched</th></tr></thead><tbody>
          {plan.cards.map((card) => <tr key={card.key} className="border-b border-border/60"><td className="p-2">{card.name}</td><td className="p-2">{card.deckANeed} / {card.deckAOwned}</td><td className="p-2">{card.deckBNeed} / {card.deckBOwned}</td><td className="p-2">{card.remainingUnknown} unknown</td></tr>)}
        </tbody></table>
      </div>
    </section>
  );
}

export default ShelfDeckPlanner;
