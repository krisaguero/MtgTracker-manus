import React from 'react';
import { useDeckTuneTheme } from '@/contexts/DeckTuneThemeContext';

type PageHeroBannerProps = {
  image: string;
  imageZine?: string;
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  titleClassName?: string;
};

/**
 * SEO-safe 16:9 page hero. Artwork has no baked-in text; the real <h1> and
 * subtitle sit on the open left half over a left-to-right contrast scrim.
 * On small screens the image anchors right (`object-right`) behind the scrim.
 */
export function PageHeroBanner({
  image,
  imageZine,
  eyebrow,
  title,
  subtitle,
  children,
  className = '',
  titleClassName = 'mt-3 max-w-2xl text-4xl font-black leading-[0.98] tracking-tight sm:text-6xl',
}: PageHeroBannerProps) {
  const { theme } = useDeckTuneTheme();
  const showZine = theme === 'zine' && Boolean(imageZine);
  return (
    <header className={`relative isolate overflow-hidden border-b-2 border-border bg-card ${className}`}>
      <img
        src={image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-500 motion-reduce:transition-none"
        style={{ opacity: showZine ? 0 : 1 }}
        loading="eager"
        decoding="async"
      />
      {imageZine ? (
        <img
          src={imageZine}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-right transition-opacity duration-500 motion-reduce:transition-none"
          style={{ opacity: showZine ? 1 : 0 }}
          loading="eager"
          decoding="async"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/10 sm:via-background/80 sm:to-transparent"
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-14 lg:py-16">
        <div className="max-w-xl lg:max-w-[48%]">
          <div className="font-mono text-xs font-black uppercase tracking-[0.22em] text-primary">{eyebrow}</div>
          <h1 className={titleClassName}>{title}</h1>
          {subtitle ? (
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">{subtitle}</p>
          ) : null}
          {children}
        </div>
      </div>
    </header>
  );
}
