import { ArrowLeft, ArrowRight, BookOpen, Database, GitBranch } from 'lucide-react';
import { Link } from 'wouter';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { buildTimeline, cueSkillLog, majorFeaturesTimeline } from '@/data/buildHistory';

export default function Changelog() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-8">
        <header className="border-b border-border pb-5">
          <Breadcrumbs items={[{ label: 'Site', href: '/sitemap' }, { label: 'Changelog' }]} />
          <Link href="/roadmap" className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-primary hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Roadmap
          </Link>
          <p className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">Build history &amp; operations notes</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Changelog</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Commit history, release notes, developer skill logs, and data-storage questions moved off the roadmap so the roadmap stays short.
          </p>
        </header>

        <section aria-labelledby="milestones-heading">
          <h2 id="milestones-heading" className="text-2xl font-black">Major features &amp; achievements</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {majorFeaturesTimeline.map((feature, index) => (
              <article key={feature.title} className="border border-border bg-card p-4">
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Milestone {String(index + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 text-base font-black">{feature.title}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {feature.links.map((link) => (
                    <Link key={link.href + link.label} href={link.href} className="inline-flex items-center gap-1 border border-primary px-2.5 py-1 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">
                      {link.label} <ArrowRight className="h-3 w-3" />
                    </Link>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="dev-log-heading">
          <div className="flex items-center gap-2">
            <GitBranch className="h-5 w-5 text-primary" />
            <h2 id="dev-log-heading" className="text-2xl font-black">Developer log · Cue skills</h2>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Review and audit work tracked by result. Passing tests and builds show validation, not a measured speedup; no before/after benchmark has been collected.
          </p>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {cueSkillLog.map((entry) => (
              <article key={entry.title} className="border border-border bg-card p-4">
                <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">{entry.status}</p>
                <h3 className="mt-1 text-base font-black">{entry.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{entry.detail}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills used">
                  {entry.skills.map((skill) => (
                    <li key={skill} className="border border-border bg-background px-2 py-1 font-mono text-[10px] font-bold text-muted-foreground">{skill}</li>
                  ))}
                </ul>
                {entry.links && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {entry.links.map((link) =>
                      link.external ? (
                        <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 border border-primary bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">
                          {link.label} <ArrowRight className="h-3 w-3" />
                        </a>
                      ) : (
                        <Link key={link.href} href={link.href} className="inline-flex min-h-9 items-center gap-1 border border-primary bg-primary/10 px-2.5 py-1 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">
                          {link.label} <ArrowRight className="h-3 w-3" />
                        </Link>
                      )
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="commit-heading">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 id="commit-heading" className="text-2xl font-black">Commit history</h2>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Verified origin/main commits and dated changelog releases, in chronological order. Commit timestamps and release-note dates are not necessarily deployment dates.
          </p>
          <ol className="mt-4 space-y-3">
            {buildTimeline.map((item, index) => (
              <li key={`${item.commit ?? item.title}-${index}`} className="border border-border/80 bg-card p-4">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-black uppercase tracking-widest">
                  <span className="text-primary">{item.date}</span>
                  <span className="border border-border bg-background px-2 py-0.5 text-muted-foreground">#{String(index + 1).padStart(2, '0')}</span>
                  <span className="border border-border bg-background px-2 py-0.5 text-muted-foreground">{item.commit ? 'Commit' : 'Release note'}</span>
                </div>
                <h3 className="mt-2 text-base font-black">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.detail}</p>
                <p className="mt-2 text-xs text-muted-foreground"><span className="font-mono font-bold uppercase tracking-wider text-foreground">Evidence:</span> {item.path}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.commit && (
                    <a href={`https://github.com/krisaguero/MtgTracker-manus/commit/${item.commit}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 border border-primary px-2.5 py-1 font-mono text-[10px] font-black uppercase text-primary hover:bg-primary hover:text-primary-foreground">
                      GitHub commit <GitBranch className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {item.sourceHref && (
                    <a href={item.sourceHref} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 border border-border px-2.5 py-1 font-mono text-[10px] font-black uppercase hover:border-primary hover:text-primary">
                      Changelog source <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {item.route && (
                    <Link href={item.route.href} className="inline-flex min-h-9 items-center gap-1 border border-border px-2.5 py-1 font-mono text-[10px] font-black uppercase hover:border-primary hover:text-primary">
                      {item.route.label} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="qa-heading" className="border-2 border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            <h2 id="qa-heading" className="text-2xl font-black">CSV import &amp; IndexedDB Q&amp;A</h2>
          </div>
          <dl className="mt-4 space-y-4 text-sm leading-6">
            <div>
              <dt className="font-bold">How large a CSV can I import?</dt>
              <dd className="mt-1 text-muted-foreground">Browser storage has different limits per browser. The current collection import lives in localStorage, which can run out of space for very large CSV files.</dd>
            </div>
            <div>
              <dt className="font-bold">Why move to IndexedDB locally?</dt>
              <dd className="mt-1 text-muted-foreground">IndexedDB holds much more data and can grow with larger collections. The plan is to handle quota errors explicitly and benchmark real export files before stating supported collection sizes.</dd>
            </div>
            <div>
              <dt className="font-bold">Does my import leave this browser?</dt>
              <dd className="mt-1 text-muted-foreground">No. Collection rows stay in this browser unless you choose a signed-in My Shelf import or export a backup yourself.</dd>
            </div>
          </dl>
        </section>

        <footer className="border-t border-border pt-5 text-xs text-muted-foreground">
          <Link href="/roadmap" className="font-bold text-primary hover:underline">← Back to the roadmap</Link>
        </footer>
      </main>
    </div>
  );
}
