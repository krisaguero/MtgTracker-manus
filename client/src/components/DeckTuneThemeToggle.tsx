import { Moon, Sun } from 'lucide-react';
import { DECKTUNE_THEMES, useDeckTuneTheme } from '@/contexts/DeckTuneThemeContext';

export function DeckTuneThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useDeckTuneTheme();
  const isObsidian = theme === 'obsidian';
  const active = DECKTUNE_THEMES[theme];

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Switch DeckTune theme"
      title={`Switch DeckTune theme (current: ${active.label})`}
      data-decktune-theme-toggle={theme}
      className={`inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2EA6A6] ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative flex h-8 w-[4.25rem] items-center rounded-full border-2 bg-[#1A1423] transition-colors duration-200 ${
          isObsidian ? 'border-[#C9342B]' : 'border-[#2EA6A6]'
        }`}
      >
        <span className={`absolute left-2 flex h-5 w-5 items-center justify-center transition-opacity ${isObsidian ? 'opacity-100' : 'opacity-40'}`}>
          <Moon className="h-4 w-4 text-[#C9342B]" />
        </span>
        <span className={`absolute right-2 flex h-5 w-5 items-center justify-center transition-opacity ${isObsidian ? 'opacity-40' : 'opacity-100'}`}>
          <Sun className="h-4 w-4 text-[#EAB537]" />
        </span>
        <span
          className={`absolute top-0.5 flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-2 bg-[#F4ECD9] shadow-sm transition-transform duration-200 ${
            isObsidian ? 'translate-x-[2.1rem] border-[#C9342B]' : 'translate-x-0.5 border-[#2EA6A6]'
          }`}
        >
          <img src={active.emblem} alt="" className="h-full w-full object-cover" draggable={false} />
        </span>
      </span>
    </button>
  );
}
