import { Link } from "wouter";

const localStorageExamples = [
  "collection imports, quantities, set reviews, and trade or proxy notes",
  "saved decks, playtest results, watchlists, alerts, and planner state",
  "theme and layout preferences",
  "your analytics choice, if you make one",
];

export default function Privacy() {
  return (
    <main className="min-h-[60vh] bg-background px-4 py-8 text-foreground sm:px-8 sm:py-12">
      <article className="mx-auto max-w-3xl">
        <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
          How this site handles data
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
          Privacy notes
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
          This is a plain-language description of the behavior implemented in
          MTG Tracker. It is not a promise about services or settings that are
          not in the code.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-6">
          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">Browsing and searches</h2>
            <p className="mt-2 text-muted-foreground">
              You can browse the public catalog, reports, and deck pages without
              an account. Card and set lookups can request data and images from
              Scryfall. A card search or retailer search is not a submission of
              your collection to MTG Tracker.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">Browser-local workspace</h2>
            <p className="mt-2 text-muted-foreground">
              Collection and deck work is local-first. The browser stores some
              workspace state so the app can remember it between visits,
              including:
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-muted-foreground">
              {localStorageExamples.map(item => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-3 text-muted-foreground">
              Browser storage is not encrypted by this app. It remains until you
              remove it, use the app’s local-data controls, or clear browser
              storage. Treat exported backup files as private.
            </p>
            <p className="mt-3 text-muted-foreground">
              During a temporary public test, the published market ledger shows
              the site owner’s owned-precon matches. Other viewers’ collection
              scans and personalized matches are not part of that public feed.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">Sign-in and cookies</h2>
            <p className="mt-2 text-muted-foreground">
              Sign-in is optional. The normal sign-in flow uses an account
              session cookie. A short-lived OAuth state cookie helps protect the
              sign-in callback; it is cleared after the callback. In
              cookie-restricted or embedded browser paths, a session token may
              instead be kept in tab-scoped session storage. The app removes the
              old cached profile copy rather than saving a signed-in name or
              email in localStorage.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">
              Analytics and optional services
            </h2>
            <p className="mt-2 text-muted-foreground">
              Optional Umami analytics is loaded only when you opt in and the
              deployment has configured an analytics endpoint and site ID. Your
              choice is stored in localStorage. No advertising or retargeting
              pixel is configured in the current client.
            </p>
            <p className="mt-3 text-muted-foreground">
              Some features call outside services when you use them: Scryfall
              for card data and images; TCGplayer for retailer links, which may
              go through Impact if affiliate tracking is configured; and,
              if separately enabled, Supabase for an explicit sign-in and manual
              workspace backup or restore. Signing in does not by itself upload
              the local workspace. AI, voice, or map tools have their own
              explicit feature actions and provider requests.
            </p>
          </section>

          <section className="border-2 border-primary/40 bg-primary/5 p-5 sm:p-6">
            <h2 className="text-xl font-black">
              Want to keep everything local?
            </h2>
            <p className="mt-2 text-muted-foreground">
              You can use the public catalog and local workspace without signing
              in or enabling cloud backup. For the exact retailer-link status,
              read the{" "}
              <Link
                href="/affiliate-disclosure"
                className="font-semibold text-primary underline underline-offset-2"
              >
                affiliate disclosure
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
