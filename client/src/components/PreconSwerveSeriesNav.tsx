import React from 'react';
import { Link } from 'wouter';

export interface PreconSwervePart {
  part: number;
  title: string;
  subtitle?: string;
  href?: string;
  comingSoon?: boolean;
}

export const PRECON_SWERVE_PARTS: PreconSwervePart[] = [
  {
    part: 1,
    title: 'Eclipsed Perfection',
    href: '/blog/commander-precon-swerve-eclipsed-perfection',
  },
  {
    part: 2,
    title: 'Warp Drive Superiority',
    href: '/blog/commander-precon-swerve-warp-drive-superiority',
  },
  {
    part: 3,
    title: 'Scrapyard Relics: Redshift',
    href: '/blog/commander-precon-swerve-scrapyard-relics-redshift',
  },
  {
    part: 4,
    title: 'Brawlternative Frontier',
    href: '/blog/commander-precon-swerve-brawlternative-frontier',
  },
  {
    part: 5,
    title: 'C14 Mono-Color Showdown',
    href: '/blog/commander-precon-swerve-c14-mono-color-showdown',
  },
  {
    part: 6,
    title: 'Latverian Revival',
    subtitle: 'Dr. Doom Custom / Sydri',
    comingSoon: true,
  },
];

export interface PreconSwerveSeriesNavProps {
  currentPart?: number;
}

export function PreconSwerveSeriesNav({ currentPart }: PreconSwerveSeriesNavProps) {
  const prevPart =
    currentPart && currentPart > 1
      ? PRECON_SWERVE_PARTS.find((p) => p.part === currentPart - 1 && p.href)
      : undefined;
  const nextPart =
    currentPart
      ? PRECON_SWERVE_PARTS.find((p) => p.part === currentPart + 1 && p.href)
      : undefined;

  return (
    <nav
      aria-label="Commander Precon Swerve Series Navigation"
      className="my-8 rounded-xl border border-border/70 bg-card/60 p-5 shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Series Navigation
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-foreground">
              Commander Precon Swerve
            </h3>
            <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              Up Next · Issue #06: Latverian Revival (Doctor Doom)
            </span>
          </div>
        </div>
        {(prevPart || nextPart) && (
          <div className="flex items-center gap-2 text-xs font-medium">
            {prevPart?.href && (
              <Link
                href={prevPart.href}
                className="rounded-md border border-border px-2.5 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                ← Part {prevPart.part}
              </Link>
            )}
            {nextPart?.href && (
              <Link
                href={nextPart.href}
                className="rounded-md border border-border px-2.5 py-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Part {nextPart.part} →
              </Link>
            )}
          </div>
        )}
      </div>

      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PRECON_SWERVE_PARTS.map((item) => {
          const isCurrent = currentPart === item.part;
          const cardClasses = [
            'flex flex-col justify-between rounded-lg border p-3 text-left transition-colors',
            isCurrent
              ? 'border-primary bg-primary/10 ring-1 ring-primary/40'
              : item.comingSoon
                ? 'border-border/50 bg-muted/30 opacity-80'
                : 'border-border/60 bg-background/60 hover:border-primary/50 hover:bg-accent/50',
          ].join(' ');

          const content = (
            <>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={
                    isCurrent
                      ? 'text-xs font-bold uppercase tracking-wide text-primary'
                      : 'text-xs font-semibold uppercase tracking-wide text-muted-foreground'
                  }
                >
                  Part {item.part}
                </span>
                {item.comingSoon && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    Coming Soon
                  </span>
                )}
                {isCurrent && !item.comingSoon && (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    Current
                  </span>
                )}
              </div>
              <div className="mt-1">
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                {item.subtitle && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.subtitle}</p>
                )}
              </div>
            </>
          );

          if (item.href && !item.comingSoon) {
            return (
              <li key={item.part}>
                <Link
                  href={item.href}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cardClasses}
                >
                  {content}
                </Link>
              </li>
            );
          }

          return (
            <li key={item.part} className={cardClasses} aria-disabled="true">
              {content}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default PreconSwerveSeriesNav;
