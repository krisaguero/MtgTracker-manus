import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme?: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  switchable = false,
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() => {
    if (switchable) {
      const stored = localStorage.getItem("theme");
      return (stored as Theme) || defaultTheme;
    }
    return defaultTheme;
  });

  useEffect(() => {
    const root = document.documentElement;
    const syncDarkClass = () => {
      const dataTheme = root.getAttribute("data-theme");
      const deckTuneTheme = root.getAttribute("data-decktune-theme");
      const isZine = deckTuneTheme === "zine" || dataTheme === "zine";
      const isDark = !isZine && (theme === "dark" || dataTheme === "v1.2-dark" || deckTuneTheme === "obsidian");
      if (isDark) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    };

    syncDarkClass();

    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "data-theme") {
          syncDarkClass();
        }
      }
    });
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme", "data-decktune-theme"],
    });

    if (switchable) {
      localStorage.setItem("theme", theme);
    }

    return () => observer.disconnect();
  }, [theme, switchable]);

  const toggleTheme = switchable
    ? () => {
        setTheme(prev => (prev === "light" ? "dark" : "light"));
      }
    : undefined;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
