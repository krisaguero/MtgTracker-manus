import { Link } from "wouter";
import { buildTcgplayerMassEntryUrl } from "@/lib/affiliateLinks";

export default function AffiliateDisclosure() {
  const affiliateTracking = buildTcgplayerMassEntryUrl("disclosure").isTracked;

  return (
    <main className="min-h-[60vh] bg-background px-4 py-8 text-foreground sm:px-8 sm:py-12">
      <article className="mx-auto max-w-3xl">
        <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">Retailer link notes</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Affiliate disclosure</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">MTG Tracker helps you open retailer searches and shopping tools. Here is how its TCGplayer links work.</p>

        <div className="mt-8 space-y-6 text-sm leading-6">
          <section className="border-2 border-primary bg-primary/5 p-5 sm:p-6">
            <h2 className="text-xl font-black">{affiliateTracking ? "Affiliate links" : "Current status: no affiliate tracking is active"}</h2>
            <p className="mt-2 text-muted-foreground">
              {affiliateTracking
                ? "Some TCGplayer links use Impact affiliate tracking. We may earn a commission on qualifying purchases at no extra cost to you."
                : "TCGplayer links using our retailer-link tool currently open direct, untracked searches or shopping tools. We do not earn a commission through those links."}
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">What happens when you use a retailer link?</h2>
            <p className="mt-2 text-muted-foreground">
              Your browser leaves MTG Tracker and opens TCGplayer’s site. TCGplayer handles its own cookies, account information, pricing, availability, and checkout under its own terms and privacy information.
              {affiliateTracking ? " Impact may record a referral and report qualifying activity to us." : " The direct links do not send referral information through Impact."}
              {" "}A search is not a prefilled cart or checkout.
            </p>
          </section>

          <section className="border-2 border-border bg-card p-5 sm:p-6">
            <h2 className="text-xl font-black">Prices and recommendations</h2>
            <p className="mt-2 text-muted-foreground">Market snapshots and deck suggestions are informational. Verify the exact printing, condition, seller, shipping, stock, and final total on the retailer’s site before buying. Nothing on this site completes a purchase for you.</p>
            <p className="mt-3 text-muted-foreground">For browser storage, sign-in, analytics, and optional backups, read the <Link href="/privacy" className="font-semibold text-primary underline underline-offset-2">privacy notes</Link>.</p>
          </section>
        </div>
      </article>
    </main>
  );
}
