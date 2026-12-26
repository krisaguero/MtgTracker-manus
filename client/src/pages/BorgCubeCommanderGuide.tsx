export default function BorgCubeCommanderGuide() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-3">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">Commander strategy</p>
        <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Borg Cube: Artifact Strategy Framework</h1>
        <p className="max-w-3xl text-base leading-7 text-muted-foreground">
          A general role-based guide to artifact creatures, token production, recursion, sacrifice payoffs, and protection. This framework is not a card-by-card decklist.
        </p>
      </header>
      <section className="grid gap-4 sm:grid-cols-2" aria-label="Strategy roles">
        {[
          ["Develop the board", "Use artifact creatures and token makers to establish a presence and give later effects something to work with."],
          ["Connect repeatable value", "Pair artifacts entering or leaving the battlefield with card draw, recursion, or resource generation."],
          ["Pick one payoff lane", "Choose whether the deck mainly wins through wide combat, graveyard value, or sacrifice-driven drain."],
          ["Protect the plan", "Leave room for flexible removal, protection, and recovery after a board reset."],
        ].map(([title, description]) => (
          <article key={title} className="border border-border bg-card p-5">
            <h2 className="font-black">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          </article>
        ))}
      </section>
      <section className="space-y-3 border-t border-border pt-6">
        <h2 className="text-xl font-black">Tune for the table</h2>
        <p className="text-sm leading-6 text-muted-foreground">Check that the mana supports the chosen color identity, the curve has useful early plays, and draw, removal, and protection fit the expected game. Test a few games, note where the plan stalls, and change a small number of slots at a time.</p>
      </section>
      <p className="text-xs text-muted-foreground">* Website updates may not appear in printed versions.</p>
      <a href="/deck-gallery" className="inline-flex border border-border px-4 py-2 text-sm font-bold hover:border-primary">Browse the public Deck Gallery</a>
    </main>
  );
}
