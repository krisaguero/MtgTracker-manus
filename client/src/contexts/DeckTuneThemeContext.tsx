import React, { createContext, useContext, useEffect, useState } from 'react';

export type DeckTuneTheme = 'zine' | 'obsidian';

export const DECKTUNE_THEME_STORAGE_KEY = 'decktune-theme';

export const DECKTUNE_THEMES: Record<DeckTuneTheme, { label: string; emblem: string; accent: string; themeColor: string }> = {
  zine: {
    label: 'Zine',
    emblem: '/brand/logo-decktune-emblem-zine-palette.jpg',
    accent: '#2EA6A6',
    themeColor: '#1A1423',
  },
  obsidian: {
    label: 'Obsidian',
    emblem: '/brand/logo-decktune-emblem-obsidian-dark.jpg',
    accent: '#C9342B',
    themeColor: '#090A0D',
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
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', DECKTUNE_THEMES[theme].themeColor);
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
