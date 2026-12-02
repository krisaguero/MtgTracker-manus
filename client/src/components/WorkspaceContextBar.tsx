import { ArrowRight, CheckCircle2, CircleDashed, Compass, Layers3, Search, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'wouter';

type WorkspaceSection = 'browse' | 'collect' | 'upgrade' | 'market' | 'journal';
type ContextConfig = { section: WorkspaceSection; label: string; title: string; detail: string; nextLabel: string; nextHref: string };

const sectionLabels: Record<WorkspaceSection, string> = { browse: 'Browse', collect: 'Collect', upgrade: 'Upgrade', market: 'Market', journal: 'Journal' };
const routeContexts: Array<{ match: (path: string) => boolean; config: ContextConfig }> = [
  { match: path => path === '/' || path.startsWith('/set') || path.startsWith('/precon'), config: { section: 'browse', label: 'Browse', title: 'Release and precon index', detail: 'Start with a set, precon, or commander and carry its context into the next decision.', nextLabel: 'Open Precon Studio', nextHref: '/precon-studio' } },
  { match: path => path.startsWith('/collection'), config: { section: 'collect', label: 'Collect', title: 'Collection workspace', detail: 'Ownership, quantities, reservations, and cost basis stay separate from market claims.', nextLabel: 'Review portfolio', nextHref: '/precon-portfolio' } },
  { match: path => path.startsWith('/deck') || path.startsWith('/brawl') || path.startsWith('/battle-box') || path.startsWith('/limited'), config: { section: 'upgrade', label: 'Upgrade', title: 'Build and test', detail: 'Move from a deck idea to a validated list, transfer plan, or play package.', nextLabel: 'Open Precon Studio', nextHref: '/precon-studio' } },
  { match: path => path.startsWith('/market') || path.startsWith('/movers') || path.startsWith('/commander-market'), config: { section: 'market', label: 'Market', title: 'Evidence before action', detail: 'Price direction, deck fit, liquidity, and collection gaps remain separate fields.', nextLabel: 'Open Market Desk', nextHref: '/market-desk' } },
  { match: path => path.startsWith('/blog') || path.startsWith('/market-report'), config: { section: 'journal', label: 'Journal', title: 'Context and history', detail: 'Read the reasoning, then return to the connected deck, card, or market workspace.', nextLabel: 'Open Market Desk', nextHref: '/market-desk' } },
];
function configFor(path: string): ContextConfig { return routeContexts.find(item => item.match(path))?.config ?? { section: 'browse', label: 'Browse', title: 'MTG Tracker workspace', detail: 'Choose a starting point, then follow the connected evidence trail.', nextLabel: 'Browse sets', nextHref: '/' }; }
const sectionIcon: Record<WorkspaceSection, typeof Compass> = { browse: Compass, collect: Layers3, upgrade: Sparkles, market: Search, journal: CircleDashed };

export function ContextBadge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'positive' | 'warning' | 'pending' }) {
  const toneClass = tone === 'positive' ? 'border-emerald-700/40 bg-emerald-700/5 text-emerald-800 dark:text-emerald-300' : tone === 'warning' ? 'border-amber-700/40 bg-amber-500/5 text-amber-800 dark:text-amber-300' : tone === 'pending' ? 'border-slate-500/40 bg-slate-500/5 text-slate-700 dark:text-slate-300' : 'border-border bg-background text-muted-foreground';
  return <span className={`inline-flex items-center gap-1 border px-2 py-1 font-mono text-[9px] font-black uppercase tracking-wider ${toneClass}`}>{children}</span>;
}

export function WorkspaceContextBar() {
  const [location] = useLocation();
  const config = configFor(location);
  const Icon = sectionIcon[config.section];
  return <aside className="border-b border-border bg-muted/20" aria-label="Workspace context"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-3 py-2.5 sm:px-5 lg:px-8"><span className="inline-flex items-center gap-1.5 font-mono text-[9px] font-black uppercase tracking-[0.18em] text-primary"><Icon className="h-3.5 w-3.5" /> {sectionLabels[config.section]}</span><span className="hidden h-4 w-px bg-border sm:block" aria-hidden="true" /><div className="min-w-0 flex-1"><strong className="text-xs font-black">{config.title}</strong><span className="ml-2 hidden text-xs text-muted-foreground lg:inline">{config.detail}</span></div><Link href={config.nextHref} className="inline-flex min-h-8 items-center gap-1 border border-primary bg-primary px-2.5 py-1.5 font-mono text-[9px] font-black uppercase tracking-wider text-primary-foreground hover:opacity-90">{config.nextLabel}<ArrowRight className="h-3 w-3" /></Link></div></aside>;
}

export function EvidenceLadder({ level = 'Observed' }: { level?: 'Observed' | 'Matched' | 'Corroborated' | 'Actionable' | 'Outcome scored' }) {
  const levels = ['Observed', 'Matched', 'Corroborated', 'Actionable', 'Outcome scored'] as const;
  const index = levels.indexOf(level);
  return <div className="flex flex-wrap items-center gap-1" aria-label={`Evidence level: ${level}`}>{levels.map((item, itemIndex) => <span key={item} className={`inline-flex items-center gap-1 border px-1.5 py-1 font-mono text-[8px] font-black uppercase tracking-wide ${itemIndex <= index ? 'border-primary/40 bg-primary/5 text-primary' : 'border-border bg-background text-muted-foreground'}`}>{itemIndex <= index ? <CheckCircle2 className="h-2.5 w-2.5" /> : <CircleDashed className="h-2.5 w-2.5" />}{item}</span>)}</div>;
}
