import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import { Link } from "wouter";
import archiveData from "@/data/dailyGeminiIdeas.json";

type ReviewStatus = "needs_review" | "keep" | "refine" | "archive";

type PublishedCard = {
  name: string;
  count: number;
  role: "spell" | "land";
  scryfallUrl?: string;
};

type PublishedDeck = {
  status: string;
  title: string;
  concept: string;
  colorIdentity: string[];
  archetype: string;
  playPattern: string;
  cards: PublishedCard[];
  validation: {
    deckSize: number;
    spells: number;
    lands: number;
    cardNames: string;
    colorIdentity: string;
    nonbasicCopyLimit: number;
  };
};

type WeeklyPod = {
  id: string;
  weekKey: string;
  lastUpdatedDate: string;
  status: string;
  boxTitle: string;
  boxTheme: string;
  decks: PublishedDeck[];
  model: string;
  createdAt: string;
  updatedAt: string;
  validatedAt: string;
  referenceUrl: string;
  validation: {
    deckCount: number;
    distinctFromCuratedBattleBox: boolean;
    distinctWithinPod: boolean;
  };
};

type Project = {
  id: string;
  weekKey: string;
  projectType: "refine_existing" | "expand_existing" | "similar_structure";
  title: string;
  relatedDecks: Array<{ title: string; url: string }>;
  rationale: string;
  suggestedNextStep: string;
  reviewStatus: ReviewStatus;
  createdAt: string;
};

type EditorialDraft = {
  id: string;
  weekKey: string;
  draftType: "weekly_companion" | "weekly_roundup";
  title: string;
  dek: string;
  bodyMarkdown: string;
  loreMode: "card_flavor_grounded" | "theme_commentary_only";
  sourceCards: Array<{ cardName: string; url: string; evidenceExcerpt: string }>;
  supportAngle: string;
  supportDisclosure: string;
  reviewStatus: ReviewStatus;
  createdAt: string;
};

type DailyIdeaArchive = {
  schemaVersion: number;
  updatedAt: string | null;
  entries: WeeklyPod[];
  projects?: Project[];
  editorialDrafts?: EditorialDraft[];
};

const archive = archiveData as DailyIdeaArchive;
const colorNames: Record<string, string> = {
  W: "White",
  U: "Blue",
  B: "Black",
  R: "Red",
  G: "Green",
};
const reviewLabels: Record<ReviewStatus, string> = {
  needs_review: "Needs review",
  keep: "Keep",
  refine: "Refine",
  archive: "Archive",
};
const projectTypeLabels = {
  refine_existing: "Refine an existing deck",
  expand_existing: "Expand a deck direction",
  similar_structure: "Try a similar structure",
};

function formatDate(date: string) {
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(parsed);
}

function cardTotal(cards: PublishedCard[]) {
  return cards.reduce((total, card) => total + card.count, 0);
}

function ReviewBadge({ status }: { status: ReviewStatus }) {
  const label = reviewLabels[status] ?? "Needs review";
  return (
    <span className="inline-flex items-center border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-primary">
      {label}
    </span>
  );
}

function ProjectQueueCard({ project }: { project: Project }) {
  return (
    <article className="border border-border bg-background p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReviewBadge status={project.reviewStatus} />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {projectTypeLabels[project.projectType] ?? project.projectType} · week of {formatDate(project.weekKey)}
        </span>
      </div>
      <h3 className="mt-3 text-lg font-black tracking-tight">{project.title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{project.rationale}</p>
      <p className="mt-3 border-l-2 border-primary/50 pl-3 text-sm leading-6">
        <span className="font-bold">Suggested next step: </span>{project.suggestedNextStep}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {project.relatedDecks.map((deck) => (
          <a
            key={`${project.id}-${deck.title}`}
            href={deck.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 border border-border px-2.5 py-1.5 text-xs font-bold hover:border-primary"
          >
            {deck.title} <ExternalLink className="h-3 w-3" />
          </a>
        ))}
      </div>
    </article>
  );
}

function EditorialDraftCard({ draft }: { draft: EditorialDraft }) {
  const isRoundup = draft.draftType === "weekly_roundup";
  return (
    <article className="border border-border bg-background p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReviewBadge status={draft.reviewStatus} />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {isRoundup ? "End-of-week roundup draft" : "Weekly companion draft"} · week of {formatDate(draft.weekKey)}
        </span>
      </div>
      <h3 className="mt-3 text-xl font-black tracking-tight">{draft.title}</h3>
      <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">{draft.dek}</p>
      <details className="mt-4 border border-border">
        <summary className="cursor-pointer px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider hover:text-primary">
          Read editorial draft
        </summary>
        <div className="whitespace-pre-wrap border-t border-border px-3 py-4 text-sm leading-7">{draft.bodyMarkdown}</div>
      </details>
      <div className="mt-4 border-l-2 border-amber-500/70 bg-amber-500/5 px-3 py-2 text-sm leading-6">
        <p className="font-bold">Optional support idea · not a live product</p>
        <p>{draft.supportAngle}</p>
        <p className="mt-1 text-xs text-muted-foreground">{draft.supportDisclosure}</p>
      </div>
      <div className="mt-4">
        <p className="font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground">
          {draft.loreMode === "card_flavor_grounded" ? "Verified card-flavor sources" : "Theme commentary · no canon claims"}
        </p>
        {draft.sourceCards.length ? (
          <ul className="mt-2 space-y-2">
            {draft.sourceCards.map((source) => (
              <li key={`${draft.id}-${source.cardName}`} className="border border-border px-3 py-2 text-xs leading-5">
                <a href={source.url} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-2 hover:text-primary">
                  {source.cardName} <ExternalLink className="inline h-3 w-3" />
                </a>
                <p className="mt-1 text-muted-foreground">{source.evidenceExcerpt}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs leading-5 text-muted-foreground">No lore facts are asserted; the draft uses theme commentary only.</p>
        )}
      </div>
    </article>
  );
}

function CardGroup({ title, cards }: { title: string; cards: PublishedCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section className="mt-6" aria-label={title}>
      <div className="mb-2 flex items-baseline justify-between gap-3 border-b border-border pb-2">
        <h4 className="font-mono text-xs font-black uppercase tracking-widest">{title}</h4>
        <span className="font-mono text-[10px] font-bold uppercase text-muted-foreground">
          {cardTotal(cards)} cards
        </span>
      </div>
      <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <li
            key={`${card.role}-${card.name}`}
            className="flex min-h-10 items-center justify-between gap-3 border border-border bg-background px-3 py-2 text-sm"
          >
            {card.scryfallUrl ? (
              <a
                href={card.scryfallUrl}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 truncate font-medium text-foreground underline decoration-border underline-offset-2 hover:text-primary"
              >
                {card.name}
              </a>
            ) : (
              <span className="min-w-0 truncate font-medium">{card.name}</span>
            )}
            <span className="shrink-0 font-mono text-xs font-bold text-muted-foreground">{card.count}×</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function colorIdentityLabel(identity: string[]) {
  return identity.length
    ? identity.map((color) => colorNames[color] ?? color).join(" · ")
    : "Colorless";
}

function CandidateDeck({ deck, index }: { deck: PublishedDeck; index: number }) {
  const spells = deck.cards.filter((card) => card.role === "spell");
  const lands = deck.cards.filter((card) => card.role === "land");
  const identityLabel = colorIdentityLabel(deck.colorIdentity);

  return (
    <section className="border border-border bg-background/70 p-4 sm:p-5" aria-labelledby={`candidate-deck-${index}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <span className="inline-flex items-center gap-1.5 border border-amber-600/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
          <Sparkles className="h-3.5 w-3.5" /> {deck.status}
        </span>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Deck {index}
        </span>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div>
          <h3 id={`candidate-deck-${index}`} className="text-xl font-black tracking-tight sm:text-2xl">{deck.title}</h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{deck.concept}</p>
        </div>
        <dl className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <div className="border border-border px-3 py-2">
            <dt className="font-mono text-[9px] font-black uppercase tracking-wider text-muted-foreground">Color identity</dt>
            <dd className="mt-1 text-xs font-bold">{identityLabel}</dd>
          </div>
          <div className="border border-border px-3 py-2">
            <dt className="font-mono text-[9px] font-black uppercase tracking-wider text-muted-foreground">Archetype</dt>
            <dd className="mt-1 text-xs font-bold">{deck.archetype}</dd>
          </div>
        </dl>
      </div>

      <p className="mt-4 border-l-2 border-primary/60 pl-3 text-sm leading-6">
        <span className="font-bold">Play pattern: </span>{deck.playPattern}
      </p>

      <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        <span className="border border-border px-2 py-1">{deck.validation.deckSize} cards · {deck.validation.spells} spells · {deck.validation.lands} lands</span>
        <span className="border border-border px-2 py-1">Card names and identity checked with Scryfall</span>
      </div>

      <CardGroup title="Spells" cards={spells} />
      <CardGroup title="Lands" cards={lands} />
    </section>
  );
}

export default function DailyGeminiIdeas() {
  const entries = [...(archive.entries ?? [])].sort((a, b) => b.weekKey.localeCompare(a.weekKey));
  const projects = [...(archive.projects ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const activeProjects = projects.filter((project) => project.reviewStatus !== "archive");
  const archivedProjects = projects.filter((project) => project.reviewStatus === "archive");
  const editorialDrafts = [...(archive.editorialDrafts ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const activeDrafts = editorialDrafts.filter((draft) => draft.reviewStatus !== "archive");
  const archivedDrafts = editorialDrafts.filter((draft) => draft.reviewStatus === "archive");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
          <Link
            href="/battle-box"
            className="inline-flex min-h-10 items-center gap-2 font-mono text-[10px] font-black uppercase tracking-wider text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Battle Box
          </Link>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border border-primary/50 bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Weekly pod archive · daily updates
            </span>
            <span className="border border-border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {entries.length} {entries.length === 1 ? "candidate week" : "candidate weeks"}
            </span>
          </div>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Daily Gemini Ideas</h1>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            One themed pod is built each week, starting with a two-deck duel pair. Daily runs continue or refine that same pod; a third or fourth deck is added only near the end of the week when it strengthens the matchups. Every deck is Scryfall-validated and remains a clearly labeled candidate outside the curated Battle Box.
          </p>
          <a
            href="/gemini/MTG_Tracker_Battle_Box_Gemini_Reference.md"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-10 items-center gap-2 border border-border bg-background px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider hover:border-primary"
          >
            Public deck reference <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-6xl space-y-8 px-4 py-7 sm:px-8 sm:py-10">
        <section className="space-y-4" aria-labelledby="review-queue-heading">
          <div className="border-b border-border pb-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="review-queue-heading" className="text-2xl font-black tracking-tight">Project review queue</h2>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {activeProjects.length} active · {archivedProjects.length} archived
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              Suggestions link to exact public Battle Box decks and begin as Needs review. To save an outcome, tell Cue “Keep,” “Refine,” or “Archive” with the project title; later Gemini runs preserve that decision. Editorial drafts below are review-only and are never auto-published.
            </p>
          </div>
          {activeProjects.length ? (
            <div className="grid gap-3 lg:grid-cols-2">
              {activeProjects.map((project) => <ProjectQueueCard key={project.id} project={project} />)}
            </div>
          ) : (
            <p className="border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">No active projects yet. Public-deck proposals will appear here for review.</p>
          )}
          {archivedProjects.length > 0 && (
            <details className="border border-border bg-card/50">
              <summary className="cursor-pointer px-4 py-3 font-mono text-[10px] font-black uppercase tracking-wider">Archived project history ({archivedProjects.length})</summary>
              <div className="grid gap-3 border-t border-border p-3 lg:grid-cols-2">
                {archivedProjects.map((project) => <ProjectQueueCard key={project.id} project={project} />)}
              </div>
            </details>
          )}
        </section>

        <section className="space-y-4" aria-labelledby="editorial-drafts-heading">
          <div className="border-b border-border pb-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="editorial-drafts-heading" className="text-2xl font-black tracking-tight">Editorial drafts</h2>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Owner approval required</span>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
              An early-week companion and Sunday roundup are prepared as drafts. Lore callbacks must cite verified public card flavor text; unsupported canon facts are omitted. Any Gumroad printable-kit mention is a hypothetical support concept, not a live offer.
            </p>
          </div>
          {activeDrafts.length ? (
            <div className="grid gap-3">
              {activeDrafts.map((draft) => <EditorialDraftCard key={draft.id} draft={draft} />)}
            </div>
          ) : (
            <p className="border border-dashed border-border px-4 py-5 text-sm text-muted-foreground">No editorial drafts have been created yet.</p>
          )}
          {archivedDrafts.length > 0 && (
            <details className="border border-border bg-card/50">
              <summary className="cursor-pointer px-4 py-3 font-mono text-[10px] font-black uppercase tracking-wider">Archived editorial drafts ({archivedDrafts.length})</summary>
              <div className="grid gap-3 border-t border-border p-3">
                {archivedDrafts.map((draft) => <EditorialDraftCard key={draft.id} draft={draft} />)}
              </div>
            </details>
          )}
        </section>

        {entries.length === 0 ? (
          <section className="border-2 border-dashed border-border bg-card/50 p-6 sm:p-8">
            <p className="font-mono text-xs font-black uppercase tracking-widest text-primary">No candidate pods published yet</p>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              The first validated weekly pod will appear here after the scheduled publisher completes.
            </p>
          </section>
        ) : (
          entries.map((entry) => (
            <article key={entry.id} className="border-2 border-border bg-card p-4 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <span className="inline-flex items-center gap-1.5 border border-amber-600/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> {entry.status}
                </span>
                <time dateTime={entry.lastUpdatedDate} className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Updated {formatDate(entry.lastUpdatedDate)}
                </time>
              </div>

              <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Week of {formatDate(entry.weekKey)}</p>
                  <h2 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{entry.boxTitle}</h2>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{entry.boxTheme}</p>
                </div>
                <span className="shrink-0 border border-border bg-background px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider">
                  {entry.decks.length} decks · {entry.model}
                </span>
              </div>

              <div className="mt-5 space-y-4">
                {entry.decks.map((deck, index) => (
                  <CandidateDeck key={`${entry.id}-${deck.title}`} deck={deck} index={index + 1} />
                ))}
              </div>

              <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-[10px] text-muted-foreground">
                <span>Daily refinements are revalidated; these candidates remain separate from curated Battle Box decks.</span>
                <a href={entry.referenceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono font-bold uppercase tracking-wider hover:text-primary">
                  Source reference <ExternalLink className="h-3 w-3" />
                </a>
              </footer>
            </article>
          ))
        )}
      </main>
    </div>
  );
}
