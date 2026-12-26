import React from "react";
import { Download } from "lucide-react";
import { shopCatalog, type ShopCatalogEntry } from "@/data/shopCatalog";

const ARTIST_CREDITS = [
  "Hopeful Vigil — Art: Jake Murray",
  "Icewrought Sentry — Art: Brian Valeza",
  "Warehouse Tabby — Art: Steve Prescott",
  "Twisted Sewer-Witch — Art: Scott Murphy",
  "Hearth Elemental — Art: Nicholas Gregory",
  "Tough Cookie — Art: Milivoj Ćeran",
];

const FAN_CONTENT_POLICY_NOTICE =
  "Unofficial Fan Content permitted under the Wizards of the Coast Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC. Free download for personal, kitchen-table use only — not for resale.";

const WORKSHEET_URL =
  "https://drive.google.com/file/d/1RTxiaxIOUVjuRA288mUyo2aUgWyyKbmi/view?usp=drivesdk";

const wildsOfEldraineProduct = shopCatalog.find(
  item => item.slug === "wilds-of-eldraine-battle-box-12pg"
);

function DownloadLink({
  href,
  children,
  primary = false,
}: {
  href: string;
  children: React.ReactNode;
  primary?: boolean;
}) {
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={
        primary
          ? "inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-4 py-2.5 font-mono text-[11px] font-black uppercase tracking-wide text-primary-foreground hover:opacity-90"
          : "inline-flex min-h-11 items-center gap-2 border-2 border-border bg-background px-4 py-2.5 font-mono text-[11px] font-black uppercase tracking-wide hover:border-primary"
      }
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      {children}
    </a>
  );
}

function CatalogListing({ product }: { product: ShopCatalogEntry }) {
  return (
    <section
      aria-labelledby={`${product.slug}-catalog-heading`}
      className="border-2 border-border bg-card p-5 sm:p-7"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div>
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
            {product.setCode} · Digital PDF
          </p>
          <h2
            id={`${product.slug}-catalog-heading`}
            className="mt-2 text-2xl font-black leading-tight"
          >
            {product.title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {product.tagline}
          </p>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Featured matchup: {product.featuredMatchup}
          </p>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <h3 className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Format
              </h3>
              <p className="mt-2 text-xs leading-5">{product.format}</p>
              <h3 className="mt-4 font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Lineup
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-5">
                {product.decks.map(deck => (
                  <li key={deck}>{deck}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                Public release notes
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-5">
                {product.highlights.map(highlight => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
              {product.freeSampleDeviceUrl || product.freeSamplePrintableUrl ? (
                <>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <DownloadLink href={product.freeSampleDeviceUrl} primary>
                      Download Dark Device Edition (PDF)
                    </DownloadLink>
                    <DownloadLink href={product.freeSamplePrintableUrl}>
                      Download Ink-Saving Printable (PDF)
                    </DownloadLink>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    Print: US Letter · 100% Actual Size
                  </p>
                  <p className="mt-3 text-xs font-bold">Scryfall artist credits</p>
                  <ul className="mt-1 space-y-1 text-xs leading-5 text-muted-foreground">
                    {(product.artistCredits ?? ARTIST_CREDITS).map(credit => (
                      <li key={credit}>{credit}</li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">
                    {FAN_CONTENT_POLICY_NOTICE}
                  </p>
                </>
              ) : (
                <p className="mt-4 text-xs font-semibold leading-5 text-muted-foreground">
                  {product.freeSampleLabel}
                </p>
              )}
            </div>
          </div>
          <p className="mt-4 font-mono text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            {product.pages === null
              ? "Edition page count pending public release"
              : `${product.pages} pages · ${product.decks.length} decks + Chaos Pack`}
          </p>
        </div>
        <span className="inline-flex min-h-10 items-center justify-center border-2 border-amber-600/40 bg-amber-500/10 px-4 py-2 font-mono text-xs font-black uppercase tracking-widest text-amber-800 dark:text-amber-200">
          {product.status === "coming_soon" ? "Full edition coming soon" : "Available"}
        </span>
      </div>
    </section>
  );
}

export default function BattleBoxPublicRelease() {
  if (!wildsOfEldraineProduct) return null;

  return (
    <>
      <section
        aria-labelledby="woe-quick-reference-heading"
        className="border-2 border-primary/50 bg-card p-5 shadow-sm sm:p-7"
      >
        <div className="max-w-4xl">
          <p className="font-mono text-[10px] font-black uppercase tracking-[0.18em] text-primary">
            Free Wilds of Eldraine sample · 2-page PDF
          </p>
          <h2
            id="woe-quick-reference-heading"
            className="mt-2 text-2xl font-black leading-tight sm:text-3xl"
          >
            Grab the Free Wilds of Eldraine Quick-Reference Battle Box Sheet
            (2-Page PDF)
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Want fast, balanced 15-minute Magic games without cracking binders
            or guessing power levels? Download this free 2-page teaser
            (available in both a high-contrast dark device version and an
            ink-saving printable) featuring one ready-to-shuffle Core 40 duel
            pair (Ardenvale Celebration vs. Sweettooth &amp; Vermin), a
            30-second mulligan cheat sheet, and engine card previews across all
            five Eldraine archetypes.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <DownloadLink
              href={wildsOfEldraineProduct.freeSampleDeviceUrl}
              primary
            >
              Download Dark Device Edition (PDF)
            </DownloadLink>
            <DownloadLink href={wildsOfEldraineProduct.freeSamplePrintableUrl}>
              Download Ink-Saving Printable (PDF)
            </DownloadLink>
          </div>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            Print: US Letter · 100% Actual Size
          </p>
          <ul
            aria-label="Quick-reference artist credits"
            className="mt-5 grid gap-x-6 gap-y-1 border-t border-border pt-4 text-xs leading-5 text-muted-foreground sm:grid-cols-2 lg:grid-cols-3"
          >
            {ARTIST_CREDITS.map(credit => (
              <li key={credit}>{credit}</li>
            ))}
          </ul>
          <p className="mt-4 border-l-2 border-primary/50 pl-3 text-xs leading-5 text-muted-foreground">
            {FAN_CONTENT_POLICY_NOTICE}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="battle-box-worksheet-heading"
        className="border-2 border-border bg-card p-5 sm:p-7"
      >
        <h2 id="battle-box-worksheet-heading" className="text-2xl font-black">
          Free 40→60 Battle Box Worksheet
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          A one-page, no-art checklist for building your 40-card core and +20-card packet.
        </p>
        <div className="mt-4">
          <DownloadLink href={WORKSHEET_URL}>Download Printable Worksheet (PDF)</DownloadLink>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Print: US Letter · 100% Actual Size. This worksheet contains no card artwork.
        </p>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          {FAN_CONTENT_POLICY_NOTICE}
        </p>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          * Website updates may not appear in printed versions.
        </p>
      </section>

      <div className="space-y-5">
        {shopCatalog.map(product => (
          <CatalogListing key={product.slug} product={product} />
        ))}
      </div>
    </>
  );
}
