import React, { useEffect, useState } from "react";
import { ArrowUpRight, CircleDollarSign, ExternalLink, Sparkles } from "lucide-react";
import { buildTcgplayerCardSearchUrl } from "@/lib/affiliateLinks";
import {
  budgetTierForPrice,
  isPreconRadarLedger,
  type PreconRadarLedger as LedgerData,
  type TrackedLedgerCard,
} from "@/lib/preconRadarLedger";

const SOURCE_DOC_URL =
  "https://docs.google.com/document/d/1jX8TNwe4An4ar5neXdHiw78DOhioGBAxeNlB_OP34c0/edit?usp=drivesdk";

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function priceTag(card: TrackedLedgerCard, data: LedgerData) {
  const tier = budgetTierForPrice(card.latestPrice, data.budgetRules);
  return (
    <span className="inline-flex flex-wrap items-center gap-1 border border-primary/50 bg-primary/5 px-2 py-1 font-mono text-[9px] font-black uppercase text-primary">
      {tier.label} · {tier.detail}
    </span>
  );
}

function LedgerBody({ data }: { data: LedgerData }) {
  return (
    <>
      <section className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Ledger budget rules">
        <BudgetRule label="Default daily spend" value={money(data.budgetRules.defaultDailySpend)} />
        <BudgetRule label="Maximum delivered budget" value={money(data.budgetRules.maxDeliveredBudget)} />
        <BudgetRule label="Penny Watch" value={`Under ${money(data.budgetRules.pennyWatchCeiling)}`} />
        <BudgetRule label="Budget Upgrade" value={`Under ${money(data.budgetRules.budgetUpgradeCeiling)}`} />
      </section>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        Preferred finish: {data.budgetRules.preferredFinish} · {data.posture} · Ruleset {data.rulesetVersion}
      </p>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="border border-border bg-background p-4" aria-label="Gameplay mechanics and rules">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="font-mono text-xs font-black uppercase tracking-wider">Mechanics &amp; rules ({data.mechanicsAndRules.length})</h3>
          </div>
          <div className="mt-3 space-y-3">
            {data.mechanicsAndRules.map((item) => (
              <article key={item.id} className="border-t border-border pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold">{item.name}</h4>
                  <span className="border border-border px-2 py-0.5 font-mono text-[9px] uppercase text-muted-foreground">{item.type}</span>
                </div>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.status}{item.sourceSet ? ` · ${item.sourceSet}` : ""}{item.projectedRelease ? ` · Projected ${item.projectedRelease}` : ""}{item.effectiveDate ? ` · Effective ${item.effectiveDate}` : ""}</p>
                {item.rulesText && <p className="mt-2 border-l-2 border-primary pl-3 text-sm italic">{item.rulesText}</p>}
                {item.changes && <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{Object.entries(item.changes).map(([label, value]) => <li key={label}><strong className="text-foreground">{label.replaceAll(/([A-Z])/g, " $1").trim()}:</strong> {Array.isArray(value) ? value.join(", ") : String(value)}</li>)}</ul>}
                {item.impactedPrecons?.length ? <p className="mt-2 text-xs leading-5"><strong>Impacted precons:</strong> {item.impactedPrecons.join(" · ")}</p> : null}
                {item.strategicNotes && <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.strategicNotes}</p>}
              </article>
            ))}
          </div>
        </section>

        <section className="border border-border bg-background p-4" aria-label="Prediction victories and discipline saves">
          <div className="flex items-center gap-2">
            <CircleDollarSign className="h-4 w-4 text-primary" aria-hidden="true" />
            <h3 className="font-mono text-xs font-black uppercase tracking-wider">Victories &amp; discipline saves ({data.victories.length})</h3>
          </div>
          <div className="mt-3 space-y-3">
            {data.victories.map((item) => (
              <article key={`${item.date}-${item.title}`} className="border-t border-border pt-3">
                <p className="font-mono text-[9px] uppercase tracking-wider text-primary">{item.date} · {item.type}</p>
                <h4 className="mt-1 text-sm font-bold leading-snug">{item.title}</h4>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <details className="mt-4 border border-border bg-background p-4">
        <summary className="cursor-pointer font-mono text-xs font-black uppercase tracking-wider">
          Tracked precon cards ({data.trackedCards.length})
        </summary>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Prices are dated source values, not live checkout quotes. The source marks every printing as nonfoil; confirm the exact printing and shipping before acting.
        </p>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {data.trackedCards.map((card) => (
            <article key={`${card.cardName}-${card.collectorNumber}`} className="min-w-0 border border-border p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-bold leading-snug">{card.cardName}</h4>
                  <p className="mt-1 font-mono text-[10px] uppercase text-muted-foreground">{card.collectorNumber} · {card.finish}</p>
                </div>
                <strong className="font-mono text-primary">{money(card.latestPrice)}</strong>
              </div>
              <div className="mt-2">{priceTag(card, data)}</div>
              <p className="mt-2 text-xs leading-5"><strong>Target precons:</strong> {card.targetPrecons.join(" · ")}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{card.status} · {card.reportsMentioned} reports · First seen {card.firstSeenDate}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{card.notes}</p>
              <a href={buildTcgplayerCardSearchUrl(card.cardName, 'precon-ledger').href} target="_blank" rel={buildTcgplayerCardSearchUrl(card.cardName, 'precon-ledger').isTracked ? 'sponsored noopener noreferrer' : 'noopener noreferrer'} className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-primary hover:underline">
                Shop on TCGplayer <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </details>
    </>
  );
}

function BudgetRule({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-border bg-background p-3">
      <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-black text-primary">{value}</p>
    </div>
  );
}

export function PreconUpgradeLedger({ initialData }: { initialData?: LedgerData }) {
  const [data, setData] = useState<LedgerData | null>(initialData ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    void fetch("/data/precon-radar-ledger.json", { cache: "no-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Feed request failed (${response.status})`);
        const payload: unknown = await response.json();
        if (!isPreconRadarLedger(payload)) throw new Error("Feed schema is invalid");
        if (!cancelled) setData(payload);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Feed unavailable");
      });
    return () => { cancelled = true; };
  }, [initialData]);

  return (
    <section id="precon-upgrade-ledger" className="mt-8 scroll-mt-4 border-2 border-primary/40 bg-card p-4 sm:p-6" aria-label="Precon upgrade and market movers ledger">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Living precon ledger</p>
          <h2 className="mt-1 text-2xl font-black">Precon upgrades &amp; market moves</h2>
          <p className="mt-1 text-xs text-muted-foreground">Source update: {data?.lastUpdated ?? "Loading…"} · Public byline: MoxLedger</p>
          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">Temporary public test — owned-precon matches are visible while this exception remains active. See the <a href="/privacy" className="underline">Privacy page</a> for details.</p>
        </div>
        <a href={SOURCE_DOC_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
          Open source Doc <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
      <div className="mt-4 border-2 border-amber-500 bg-amber-500/10 p-3" role="note">
        <p className="mt-1 text-xs leading-5 text-muted-foreground">This display is temporary for testing. Keep ownership-matched records internal before treating this surface as a permanent public feature.</p>
      </div>
      {error ? (
        <p role="status" className="mt-4 border border-border p-3 text-sm text-muted-foreground">The current ledger feed could not be loaded: {error}</p>
      ) : data ? (
        <LedgerBody data={data} />
      ) : (
        <p role="status" className="mt-4 text-sm text-muted-foreground">Loading the current ledger feed…</p>
      )}
    </section>
  );
}
