import React from 'react';
import { Link } from 'wouter';
import { ChevronRight, Home } from 'lucide-react';

export type Crumb = { label: string; href?: string };

/**
 * Consistent Home › Section › Page breadcrumbs for nested routes.
 * The final crumb is rendered as plain text with aria-current="page".
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        <li>
          <Link href="/" className="inline-flex min-h-8 items-center gap-1 hover:text-primary" aria-label="Home">
            <Home className="h-3 w-3" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </li>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-1">
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              {item.href && !last ? (
                <Link href={item.href} className="inline-flex min-h-8 items-center hover:text-primary">
                  {item.label}
                </Link>
              ) : (
                <span className="inline-flex min-h-8 items-center text-foreground" aria-current={last ? 'page' : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
