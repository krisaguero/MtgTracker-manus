import React, { useEffect } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import {
  brawlDecks as decks,
  brawlDeckPath,
  cardImage,
  cardImageFallback,
  type BrawlBoxDeck,
} from "@/lib/brawlDecks";

const personalDecks = decks.filter(deck => !deck.archiveSource);
const publicArchiveDecks = decks.filter(deck => Boolean(deck.archiveSource));

export default function BrawlBox() {
  useEffect(() => {
    document.title =
      "Brawlternatives · Custom Brawl Alternatives | MTG Sets Tracker";
    const description =
      "Precon-themed and custom non-precon, self-built 60-card Commander-preview decks as a casual alternative to official Brawl. This is a custom house concept, not official Magic Brawl.";
    let meta = document.querySelector(
      'meta[name="description"]'
    ) as HTMLMetaElement | null;
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.appendChild(meta);
    }
    meta.content = description;
    return () => {
      if (created && meta?.parentNode) meta.parentNode.removeChild(meta);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b-2 border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Home
          </Link>
          <div className="mt-6 max-w-4xl">
            <p className="font-mono text-xs font-black uppercase tracking-[0.22em] text-primary">
              Kris Aguero’s personal deck shelf · custom alternatives to Brawl
            </p>
            <h1 className="mt-3 text-4xl font-black leading-[0.98] tracking-tight sm:text-6xl">
              Brawlternatives
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
              Precon-themed and custom non-precon, self-built, non-tuned 60-card
              Commander-preview decks: casual alternatives to official Brawl,
              not official Magic Brawl lists. Explore Dr. Madison Li, Araumi,
              Marchesa and Taigam, alongside clearly labeled public works in
              progress for The Wise Mothman, Rakdos and Karlov. Drafts keep
              their unresolved counts, names and identity warnings visible. This
              custom house concept is not a claim of tuned or tournament-ready
              lists.
            </p>
            <p className="mt-3 max-w-3xl text-xs leading-5 text-muted-foreground">
              Also on the separate public shelf: the untested Gisa and Geralf
              graveyard child, built from a public Gallery source without
              changing its saved list.{" "}
              <a
                href="#public-archive-children"
                className="font-bold text-primary underline"
              >
                Jump to Deck Brewery offshoots
              </a>
              .
            </p>
          </div>
          <p className="mt-4 text-[10px] leading-5 text-muted-foreground">
            Card names, color identity, and legality checked against{" "}
            <a
              className="underline"
              href="https://scryfall.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Scryfall
            </a>
            : original entries on October 16, 2026; Marchesa and new deck
            reviews on October 17, 2026. Unresolved draft names are marked
            unknown, never assumed legal. Madison’s added basic lands and the
            cards moved to its optional sideboard are disclosed in its list
            audit. Marchesa’s notes clarify card interactions without changing
            the supplied card copies.
          </p>
          <p className="mt-2 text-[10px] leading-5 text-muted-foreground">
            Representative card images from{" "}
            <a
              className="underline"
              href="https://scryfall.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Scryfall
            </a>
            , not proof of ownership. Card imagery © Wizards of the Coast.
            Printing details and deck credits remain on each deck page.
          </p>
        </div>{" "}
      </header>
      <main className="mx-auto max-w-7xl space-y-8 px-4 py-7 sm:px-8 sm:py-10">
        <BrawlDeckGrid decks={personalDecks} />
        {publicArchiveDecks.length > 0 && (
          <section
            id="public-archive-children"
            className="space-y-5 border-t-2 border-primary/40 pt-6"
            aria-label="Public archive-derived Brawlternative children"
          >
            <div className="max-w-4xl">
              <p className="font-mono text-xs font-black uppercase tracking-[0.2em] text-primary">
                Separate public shelf · work in progress
              </p>
              <h2 className="mt-2 text-2xl font-black">
                Deck Brewery offshoots
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                These are independent, untested Commander-preview children built
                from public Deck Gallery lists. They do not edit the source
                lists or establish an unconfirmed original commander. They are
                not official Brawl or legally verified decks.
              </p>
            </div>
            <BrawlDeckGrid decks={publicArchiveDecks} />
          </section>
        )}
        <section className="border-t-2 border-border pt-5">
          <h2 className="text-xl font-black">Keep the boxes distinct</h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-muted-foreground">
            Brawlternatives holds personal, precon-themed and custom non-precon
            Commander-preview experiments as an alternative to official Brawl.
            The Retro Battle Box is still the separate, shared non-Commander
            duel set. Use the Battle Box’s local inventory queue for its public
            lists; this page does not publish scan-derived ownership or proxy
            flags.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/battle-box"
              className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
            >
              Retro Battle Box <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/battle-box-proxy-print"
              className="inline-flex min-h-11 items-center gap-2 border-2 border-border px-4 py-2 font-mono text-xs font-black uppercase hover:border-primary"
            >
              Proxy-print how-to <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
        <details className="mt-8 border border-border bg-card p-4">
          <summary className="cursor-pointer font-mono text-xs font-black uppercase tracking-widest text-muted-foreground">
            Notes &amp; format disclaimers
          </summary>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <div className="flex gap-3 border border-primary/40 bg-primary/5 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <h2 className="font-mono text-xs font-black uppercase tracking-widest">
                  Personal data omitted
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Owned counts and proxy annotations are omitted from this
                  shared list.
                </p>
              </div>
            </div>
            <div className="flex gap-3 border border-amber-600/50 bg-amber-500/5 p-4">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <h2 className="font-mono text-xs font-black uppercase tracking-widest">
                  Not official Brawl
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Brawlternatives are custom Commander-preview builds—not
                  official Magic Brawl lists or 100-card Commander decks.
                </p>
              </div>
            </div>
            <div className="border border-border bg-card p-4">
              <h2 className="font-mono text-xs font-black uppercase tracking-widest">
                Separate from Retro Battle Box
              </h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                The Retro Battle Box remains its own shared set of non-Commander
                60-card duel decks.
              </p>
              <Link
                href="/battle-box"
                className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase tracking-wider text-primary underline"
              >
                Open Retro Battle Box <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </details>
      </main>
    </div>
  );
}
function BrawlDeckGrid({ decks }: { decks: BrawlBoxDeck[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {decks.map(deck => (
        <div
          key={deck.id}
          id={deck.id}
          className="flex flex-col overflow-hidden border border-border bg-card"
        >
          <img
            src={cardImage(deck.commander)}
            alt={deck.commander}
            className="h-48 w-full object-cover object-top"
            loading="lazy"
            onError={e => {
              const fallback =
                cardImageFallback(deck.commander) ?? cardImage(deck.commander);
              if (fallback && e.currentTarget.src !== fallback)
                e.currentTarget.src = fallback;
            }}
          />
          <div className="flex flex-1 flex-col p-4">
            <div className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              {deck.commanderColorIdentityLabel}
            </div>
            <h3 className="mt-1 text-lg font-black">{deck.title}</h3>
            <p className="text-xs font-semibold text-primary">
              {deck.commander}
            </p>
            <p className="mt-2 flex-1 text-xs leading-5 text-muted-foreground">
              {deck.subtitle}
            </p>
            <Link
              href={brawlDeckPath(deck.id)}
              className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-black uppercase tracking-wider text-primary underline"
            >
              Open Deck →
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
