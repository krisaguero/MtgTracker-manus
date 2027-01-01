import { Home } from "lucide-react";
import { Link } from "wouter";
import { useDeckTuneTheme } from "@/contexts/DeckTuneThemeContext";

const SPRITES = {
  obsidian: "/images/decktune/sprite-404-empty-hand-obsidian-dark.jpg",
  zine: "/images/decktune/sprite-404-empty-hand-zine-light.jpg",
} as const;

export default function NotFound() {
  const { theme } = useDeckTuneTheme();

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-3xl border-2 border-border bg-card p-6 text-center sm:p-10">
        <img
          src={SPRITES[theme]}
          alt="An empty hand of cards"
          className="mx-auto mb-6 aspect-[4/3] w-full max-w-md border border-border object-cover"
          width="800"
          height="600"
        />
        <p className="font-mono text-xs font-black uppercase tracking-[0.22em] text-primary">404 · Empty hand</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">That page slipped out of the deck.</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-muted-foreground sm:text-base">
          The link may have moved or been renamed. Shuffle back to the table and pick another route.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex min-h-11 items-center gap-2 border-2 border-primary bg-primary px-5 py-2 font-mono text-xs font-black uppercase tracking-wider text-primary-foreground hover:opacity-90"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Go Home
        </Link>
      </div>
    </main>
  );
}
