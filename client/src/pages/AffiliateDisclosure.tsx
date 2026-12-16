import { Link } from "wouter";

export default function AffiliateDisclosure() {
  return (
    <main className="min-h-[60vh] bg-background px-4 py-8 text-foreground sm:px-8 sm:py-12">
      <article className="mx-auto max-w-3xl">
        <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">
          Retailer link notes
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
          Affiliate disclosure
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
          MTG Tracker sometimes helps you open a retailer search for a card.
          Here is what those links do today.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-6">
          <section className="border-2 border-primary bg-primary/5 p-5 sm:p-6">
            <h2 className="text-xl font-black">
              Current status: no affiliate tracking is active
            </h2>
            <p className="mt-2 text-muted-foreground">
              The current TCGplayer button opens a direct, single-card search
              URL. It is not a prefilled cart or checkout, and the code
              currently includes no Impact tracking parameter, Impact script, or
              other configured affiliate handoff. We do not describe these
              current searches as affiliate links, and no TCGplayer commission
              is represented as active here.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">
              What happens when you use a retailer link?
            </h2>
            <p className="mt-2 text-muted-foreground">
              Your browser leaves MTG Tracker and opens TCGplayer’s site.
              TCGplayer then handles its own cookies, account information,
              pricing, availability, and checkout under its own terms and
              privacy information. MTG Tracker does not see what you buy through
              this search link.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">
              If affiliate tracking is added later
            </h2>
            <p className="mt-2 text-muted-foreground">
              If a real Impact configuration is added, this page and the nearby
              sitewide disclosure should be updated before those links are
              presented as affiliate links. At that point, a qualifying purchase
              may earn a commission without changing the price you see; the
              exact tracking behavior will be described here based on the
              deployed code.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">Prices and recommendations</h2>
            <p className="mt-2 text-muted-foreground">
              Market snapshots and deck suggestions are informational. Verify
              the exact printing, condition, seller, shipping, stock, and final
              total on the retailer’s site before buying. Nothing on this site
              completes a purchase for you.
            </p>
            <p className="mt-3 text-muted-foreground">
              For browser storage, sign-in, analytics, and optional backups,
              read the{" "}
              <Link
                href="/privacy"
                className="font-semibold text-primary underline underline-offset-2"
              >
                privacy notes
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </main>
  );
}
