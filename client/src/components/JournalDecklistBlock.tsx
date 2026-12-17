import React, { useState } from "react";
import { Link } from "wouter";

export interface JournalDecklistBlockProps {
  title: string;
  downloadUrl: string;
  text: string;
  makesItHumCards?: string[];
}

const DECK_GALLERY_BY_DOWNLOAD: Record<string, string> = {
  "/decklists/eclipsed-perfection-atraxa.txt": "/deck-gallery/precon-swerve-part-1-atraxa-eclipsed-perfection",
"/decklists/warp-drive-superiority-breya.txt": "/deck-gallery/precon-swerve-part-2-breya-warp-drive-superiority",
"/decklists/scrapyard-relics-redshift-osgir.txt": "/deck-gallery/precon-swerve-part-3-osgir-scrapyard-relics-redshift",
"/decklists/brawlternative-frontier-marath.txt": "/deck-gallery/precon-swerve-part-4-marath-brawlternative-frontier",
"/decklists/c14-showdown-nahiri.txt": "/deck-gallery/precon-swerve-part-5-nahiri-forged-in-stone",
"/decklists/c14-showdown-ob-nixilis.txt": "/deck-gallery/precon-swerve-part-5-ob-nixilis-sworn-to-darkness",
};

export function JournalDecklistBlock({
  title,
  downloadUrl,
  text,
  makesItHumCards = [],
}: JournalDecklistBlockProps) {
  const [copied, setCopied] = useState(false);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const humSet = new Set(makesItHumCards.map((c) => c.trim().toLowerCase()));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write failed silently
    }
  };

  const lines = text.split(/\r?\n/);
const galleryHref = DECK_GALLERY_BY_DOWNLOAD[downloadUrl];

  return (
    <div className="relative border-2 border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-bold tracking-wide text-foreground">
          {title}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            {copied ? "Copied!" : "Copy for MTGO / Arena"}
          </button>
          <a
            href={downloadUrl}
            download
            className="rounded border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            Download .txt
          </a>
{galleryHref && (<Link href={galleryHref} className="rounded border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted">Open in Deck Archive →</Link>)}
        </div>
      </div>

      {hoveredCard && (
        <div className="pointer-events-none mt-3 flex items-center gap-3 rounded border border-border bg-background/95 p-2 shadow-sm">
          <img
            src={`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(hoveredCard)}&format=image&version=normal`}
            alt={hoveredCard}
            className="h-44 w-auto rounded border border-border shadow-md"
          />
          <span className="text-xs font-medium text-muted-foreground">
            {hoveredCard}
          </span>
        </div>
      )}

      <div className="mt-3 max-h-[460px] overflow-y-auto rounded border border-border bg-background p-3 font-mono text-xs leading-6">
        {lines.map((rawLine, index) => {
          const line = rawLine.trim();
          if (!line) {
            return <div key={index} className="h-2" />;
          }

          if (line.startsWith("//")) {
            return (
              <div
                key={index}
                className="text-primary font-bold mt-2 first:mt-0"
              >
                {line}
              </div>
            );
          }

          const match = line.match(/^(\d+)\s+(.+)$/);
          if (match) {
            const quantity = match[1];
            const cardName = match[2].trim();
            const isHum = humSet.has(cardName.toLowerCase());

            return (
              <div key={index} className="flex flex-wrap items-center gap-2">
                <span className="w-6 text-right text-muted-foreground">
                  {quantity}
                </span>
                <Link
                  href={`/card/${encodeURIComponent(cardName)}`}
                  onMouseEnter={() => setHoveredCard(cardName)}
                  onMouseLeave={() => setHoveredCard(null)}
                  className="hover:text-primary hover:underline"
                >
                  {cardName}
                </Link>
                {isHum && (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-primary">
                    MAKES IT HUM
                  </span>
                )}
              </div>
            );
          }

          return <div key={index}>{line}</div>;
        })}
      </div>
    </div>
  );
}

export default JournalDecklistBlock;
