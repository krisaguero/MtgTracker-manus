import React, { createContext, useContext, useEffect, useState } from 'react';
import { recordThemeSeen } from '@/lib/achievementEngine';

export type DeckTuneTheme = 'zine' | 'obsidian';

export const DECKTUNE_THEME_STORAGE_KEY = 'decktune-theme';

export const DECKTUNE_THEMES: Record<
  DeckTuneTheme,
  { label: string; emblem: string; accent: string; themeColor: string; favicon: string; toggleTooltip: string }
> = {
  zine: {
    label: 'Zine',
    emblem: '/brand/logo-decktune-emblem-zine-palette.jpg',
    accent: '#0E4F8C',
    themeColor: '#F2ECE0',
    favicon: '/brand/favicon-decktune-zine-light-easter-egg.jpg',
    toggleTooltip: 'Matinee Mix',
  },
  obsidian: {
    label: 'Obsidian',
    emblem: '/brand/logo-decktune-emblem-obsidian-dark.jpg',
    accent: '#F06A60',
    themeColor: '#0B0B0D',
    favicon: '/brand/favicon-decktune-obsidian-dark-easter-egg.jpg',
    toggleTooltip: 'Crank to 11',
  },
};

export function readStoredDeckTuneTheme(): DeckTuneTheme {
  if (typeof window === 'undefined') return 'zine';
  try {
    return localStorage.getItem(DECKTUNE_THEME_STORAGE_KEY) === 'obsidian' ? 'obsidian' : 'zine';
  } catch {
    return 'zine';
  }
}

export function applyDeckTuneTheme(theme: DeckTuneTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.decktuneTheme = theme;
  // Zine is a light theme. Never keep the dark class or white icon filter when it is active.
  if (theme === 'zine') {
    document.documentElement.classList.remove('dark');
    if (document.documentElement.getAttribute('data-theme') === 'v1.2-dark') {
      document.documentElement.setAttribute('data-theme', 'zine');
    }
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', DECKTUNE_THEMES[theme].themeColor);
  document
    .querySelectorAll<HTMLLinkElement>('link[data-decktune-favicon]')
    .forEach((link) => link.setAttribute('href', DECKTUNE_THEMES[theme].favicon));
  let manifestLink = document.querySelector<HTMLLinkElement>('link[data-decktune-manifest]');
  if (!manifestLink) {
    manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.setAttribute('data-decktune-manifest', '');
    document.head.appendChild(manifestLink);
  }
  manifestLink.setAttribute('href', theme === 'obsidian' ? '/manifest-dark.webmanifest' : '/manifest.webmanifest');
  recordThemeSeen(theme);
}

type DeckTuneThemeContextValue = {
  theme: DeckTuneTheme;
  setTheme: (theme: DeckTuneTheme) => void;
  toggleTheme: () => void;
};

const DeckTuneThemeContext = createContext<DeckTuneThemeContextValue>({
  theme: 'zine',
  setTheme: () => {},
  toggleTheme: () => {},
});

export function DeckTuneThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<DeckTuneTheme>(() => readStoredDeckTuneTheme());

  useEffect(() => {
    applyDeckTuneTheme(theme);
    try {
      localStorage.setItem(DECKTUNE_THEME_STORAGE_KEY, theme);
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
  }, [theme]);

  const setTheme = (next: DeckTuneTheme) => setThemeState(next === 'obsidian' ? 'obsidian' : 'zine');
  const toggleTheme = () => setThemeState((previous) => (previous === 'zine' ? 'obsidian' : 'zine'));

  return <DeckTuneThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</DeckTuneThemeContext.Provider>;
}

export function useDeckTuneTheme() {
  return useContext(DeckTuneThemeContext);
}
