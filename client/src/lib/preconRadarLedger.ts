import { z } from "zod";

export type BudgetRules = {
  defaultDailySpend: number;
  maxDeliveredBudget: number;
  pennyWatchCeiling: number;
  budgetUpgradeCeiling: number;
  preferredFinish: string;
};

export type LedgerMechanic = {
  id: string;
  name: string;
  type: string;
  status: string;
  sourceSet?: string;
  projectedRelease?: string;
  effectiveDate?: string;
  rulesText?: string;
  changes?: Record<string, unknown>;
  impactedPrecons?: string[];
  strategicNotes?: string;
};

export type LedgerVictory = {
  date: string;
  type: string;
  title: string;
  description: string;
};

export type TrackedLedgerCard = {
  cardName: string;
  collectorNumber: string;
  finish: string;
  targetPrecons: string[];
  firstSeenDate: string;
  reportsMentioned: number;
  firstPrice: number;
  latestPrice: number;
  status: string;
  notes: string;
};

export type PreconRadarLedger = {
  lastUpdated: string;
  posture: string;
  rulesetVersion: string;
  budgetRules: BudgetRules;
  mechanicsAndRules: LedgerMechanic[];
  victories: LedgerVictory[];
  trackedCards: TrackedLedgerCard[];
};

export type BudgetTier = {
  label: string;
  detail: string;
};

export function budgetTierForPrice(price: number, rules: BudgetRules): BudgetTier {
  if (price < rules.pennyWatchCeiling) {
    return { label: "Penny Watch", detail: `Under $${rules.pennyWatchCeiling.toFixed(2)}` };
  }
  if (price < rules.budgetUpgradeCeiling) {
    return { label: "Budget Upgrade", detail: `Under $${rules.budgetUpgradeCeiling.toFixed(2)}` };
  }
  if (price <= rules.maxDeliveredBudget) {
    return { label: "Above upgrade ceiling", detail: "Card price only; check delivery" };
  }
  return { label: "Over delivered cap", detail: `Card price above $${rules.maxDeliveredBudget.toFixed(2)}` };
}

const nonnegative = z.number().finite().nonnegative();
const text = z.string().min(1);
const stringList = z.array(text);
const optionalText = text.optional();
const ledgerSchema = z.object({
  lastUpdated: text.refine((value) => Number.isFinite(Date.parse(value)), "Invalid timestamp"),
  posture: text,
  rulesetVersion: text,
  budgetRules: z.object({
    defaultDailySpend: nonnegative,
    maxDeliveredBudget: nonnegative,
    pennyWatchCeiling: nonnegative,
    budgetUpgradeCeiling: nonnegative,
    preferredFinish: text,
  }),
  mechanicsAndRules: z.array(z.object({
    id: text,
    name: text,
    type: text,
    status: text,
    sourceSet: optionalText,
    projectedRelease: optionalText,
    effectiveDate: optionalText,
    rulesText: optionalText,
    changes: z.record(z.string(), z.union([z.string(), stringList])).optional(),
    impactedPrecons: stringList.optional(),
    strategicNotes: optionalText,
  })),
  victories: z.array(z.object({
    date: text,
    type: text,
    title: text,
    description: text,
  })),
  trackedCards: z.array(z.object({
    cardName: text,
    collectorNumber: text,
    finish: text,
    targetPrecons: stringList,
    firstSeenDate: text,
    reportsMentioned: z.number().int().nonnegative(),
    firstPrice: nonnegative,
    latestPrice: nonnegative,
    status: text,
    notes: text,
  })),
});

export function isPreconRadarLedger(value: unknown): value is PreconRadarLedger {
  return ledgerSchema.safeParse(value).success;
}
