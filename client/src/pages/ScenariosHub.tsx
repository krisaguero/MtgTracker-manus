import { useEffect, useState } from 'react';
import { Link } from 'wouter';

type CampaignScenario = {
  id: string;
  chapter: string;
  format: string;
  starting_life: number;
  turns: number;
  commanders: string[];
  twist: string;
  arena_duel_seed: string;
};

type CampaignData = {
  campaign_title: string;
  version: string;
  lorebook_doc: string;
  scenarios: CampaignScenario[];
};

const vaultDecks = [
  { file: 'borg-cube-master-orzhov.txt', title: 'Borg Cube Master', colors: 'Orzhov' },
  { file: 'star-wars-bounty-syndicate-jund.txt', title: 'Bounty Syndicate', colors: 'Jund' },
  { file: 'star-wars-jedi-rebel-bant.txt', title: 'Jedi Rebel Alliance', colors: 'Bant' },
  { file: 'star-wars-separatist-walkers-mardu.txt', title: 'Separatist Walkers', colors: 'Mardu' },
  { file: 'star-wars-sith-empire-grixis.txt', title: 'Sith Empire', colors: 'Grixis' },
  { file: 'starfleet-command-phase2-azorius.txt', title: 'Starfleet Command, Phase II', colors: 'Azorius' },
] as const;

export default function ScenariosHub() {
  const [campaign, setCampaign] = useState<CampaignData | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/data/campaign-scenarios.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Scenario data could not be loaded.');
        return response.json() as Promise<CampaignData>;
      })
      .then(setCampaign)
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      });

    return () => controller.abort();
  }, []);

  const lorebookHref = campaign?.lorebook_doc || '/docs/multiverse-sidekick-lorebook.md';

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
          <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
            Sidekick campaign archive
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
            <div>
              <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
                Campaign Scenarios &amp; Lorebook
              </h1>
              <p className="mt-3 max-w-3xl text-base leading-7 text-muted-foreground">
                Cross-deck chapters, table twists, and six ready-to-download Sidekick Vault lists.
              </p>
            </div>
            <span className="border border-border bg-background px-3 py-2 font-mono text-xs font-bold uppercase">
              {campaign ? `Lorebook data v${campaign.version}` : 'Campaign hub'}
            </span>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={lorebookHref}
              className="inline-flex min-h-11 items-center border-2 border-primary bg-primary px-4 py-2 text-sm font-black text-primary-foreground hover:opacity-90"
            >
              Read the full lorebook
            </a>
            <Link
              href="/trade-pod"
              className="inline-flex min-h-11 items-center border-2 border-border bg-background px-4 py-2 text-sm font-black hover:border-primary"
            >
              Open Pod Trading
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-8">
        <section aria-labelledby="scenarios-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
                {campaign?.campaign_title || 'Multiverse Sidekick Lorebook Chronicles'}
              </p>
              <h2 id="scenarios-heading" className="mt-1 text-2xl font-black sm:text-3xl">
                Campaign scenarios
              </h2>
            </div>
            {campaign && (
              <span className="font-mono text-xs uppercase text-muted-foreground">
                {campaign.scenarios.length} chapters
              </span>
            )}
          </div>

          {loadError ? (
            <p className="border border-destructive/40 bg-destructive/5 p-4 text-sm" role="alert">
              Campaign scenarios could not be loaded. Refresh the page to try again.
            </p>
          ) : !campaign ? (
            <p className="border border-border bg-card p-4 text-sm text-muted-foreground" role="status">
              Loading campaign scenarios…
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {campaign.scenarios.map((scenario) => (
                <article key={scenario.id} className="border-2 border-border bg-card p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <p className="font-mono text-[10px] font-black uppercase tracking-[0.16em] text-primary">
                        {scenario.id.replace(/_/g, ' ')}
                      </p>
                      <h3 className="mt-1 text-xl font-black sm:text-2xl">{scenario.chapter}</h3>
                    </div>
                    <span className="border border-border bg-background px-2 py-1 font-mono text-[10px] font-black uppercase">
                      {scenario.format}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="font-mono text-[10px] font-bold uppercase text-muted-foreground">Starting life</dt>
                      <dd className="mt-1 font-black">{scenario.starting_life}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[10px] font-bold uppercase text-muted-foreground">Turn limit</dt>
                      <dd className="mt-1 font-black">{scenario.turns} turns</dd>
                    </div>
                  </dl>
                  <div className="mt-4">
                    <h4 className="font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">Commanders</h4>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {scenario.commanders.map((commander) => (
                        <li key={commander} className="border border-border bg-background px-2 py-1 text-xs font-semibold">
                          {commander}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="mt-4 border-l-2 border-primary pl-3 text-sm leading-6">
                    <strong>Table twist:</strong> {scenario.twist}
                  </p>
                  <details className="mt-4 border-t border-border pt-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Link href={`/arena-duel?seed=${encodeURIComponent(scenario.arena_duel_seed)}&scenario=${encodeURIComponent(scenario.id)}`} className="inline-flex items-center border border-primary bg-primary px-3 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider text-primary-foreground hover:opacity-90">
                        Launch in AI Arena →
                      </Link>
                    </div>
                    <summary className="cursor-pointer font-mono text-[10px] font-black uppercase tracking-wider text-primary">
                      Arena duel seed
                    </summary>
                    <code className="mt-2 block overflow-x-auto whitespace-pre-wrap break-all bg-background p-3 text-xs leading-5">
                      {scenario.arena_duel_seed}
                    </code>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="vault-heading" className="border-t-2 border-border pt-8">
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">Six decklists</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
            <h2 id="vault-heading" className="text-2xl font-black sm:text-3xl">Sidekick Vault downloads</h2>
            <p className="text-sm text-muted-foreground">Plain-text lists for saving or importing.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {vaultDecks.map((deck) => (
              <article key={deck.file} className="flex flex-wrap items-center justify-between gap-3 border-2 border-border bg-card p-4">
                <div>
                  <h3 className="font-black">{deck.title}</h3>
                  <p className="mt-1 font-mono text-xs uppercase text-muted-foreground">{deck.colors}</p>
                </div>
                <a
                  href={`/decklists/sidekick-vault/${deck.file}`}
                  download={deck.file}
                  className="inline-flex min-h-10 items-center border border-primary px-3 py-2 text-xs font-black text-primary hover:bg-primary hover:text-primary-foreground"
                >
                  Download .txt
                </a>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
