import { useEffect, useState } from 'react';

export interface ShelfLegendaryArtSelection {
  name: string;
  imageUrl: string;
}

interface ShelfLegendaryArtPickerProps {
  selection: ShelfLegendaryArtSelection | null;
  onChange: (selection: ShelfLegendaryArtSelection | null) => void;
}

interface ScryfallImageSet { art_crop?: string; }
interface ScryfallFace { image_uris?: ScryfallImageSet; type_line?: string; }
interface ScryfallCard {
  name?: string;
  type_line?: string;
  image_uris?: ScryfallImageSet;
  card_faces?: ScryfallFace[];
}

function trustedArtUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'cards.scryfall.io';
  } catch {
    return false;
  }
}

function mapCard(card: ScryfallCard): ShelfLegendaryArtSelection | null {
  if (typeof card.name !== 'string' || !card.name.trim()) return null;
  const faces = card.card_faces ?? [];
  const typeLine = card.type_line ?? faces.map((face) => face.type_line ?? '').join(' // ');
  if (!/\blegendary\b/i.test(typeLine)) return null;
  const imageUrl = card.image_uris?.art_crop ?? faces.find((face) => face.image_uris?.art_crop)?.image_uris?.art_crop;
  return trustedArtUrl(imageUrl) ? { name: card.name, imageUrl } : null;
}

export function ShelfLegendaryArtPicker({ selection, onChange }: ShelfLegendaryArtPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ShelfLegendaryArtSelection[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('Search for a commander or other legendary card.');

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      setMessage('Type at least two characters to search legendary cards.');
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setMessage('Searching Scryfall for legendary card art…');
      try {
        const q = `type:legendary name:${term}`;
        const response = await fetch(`https://api.scryfall.com/cards/search?q=${encodeURIComponent(q)}&unique=cards&order=name&page=1`, { signal: controller.signal });
        if (!response.ok) throw new Error('Scryfall search is unavailable right now.');
        const payload = await response.json() as { data?: ScryfallCard[] };
        const cards = Array.isArray(payload.data) ? payload.data.map(mapCard).filter((card): card is ShelfLegendaryArtSelection => card !== null).slice(0, 12) : [];
        setResults(cards);
        setMessage(cards.length ? `${cards.length} legendary card${cards.length === 1 ? '' : 's'} found. Select one to preview it.` : 'No matching legendary card art found.');
      } catch (error) {
        if (!controller.signal.aborted) {
          setResults([]);
          setMessage(error instanceof Error ? error.message : 'Could not search for card art.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  return <section className="space-y-3 rounded-xl border border-border bg-background p-4" aria-label="Choose legendary card profile art">
    <div><h3 className="font-semibold">Profile art</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Keep the generated fantasy artwork or choose a commander/legend card’s art crop. Scryfall-hosted art is used; your selection appears on the profile only when you make the profile public.</p></div>
    <label className="grid gap-1 text-sm font-medium">Search legendary cards<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. Marchesa, Atraxa, Alesha" className="min-h-11 rounded-lg border border-border bg-card px-3 font-normal" /></label>
    <p role="status" aria-live="polite" className="text-xs text-muted-foreground">{loading ? 'Searching…' : message}</p>
    {selection && <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3"><img src={selection.imageUrl} alt={`${selection.name} card artwork`} className="h-16 w-24 rounded-lg object-cover" /><div className="min-w-0 flex-1"><strong className="block truncate text-sm">{selection.name}</strong><span className="text-xs text-muted-foreground">Selected profile art</span></div><button type="button" onClick={() => onChange(null)} className="min-h-10 rounded-lg border border-border px-3 text-xs font-semibold hover:border-primary">Use generated art</button></div>}
    {results.length > 0 && <ul className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3" aria-label="Legendary card search results">{results.map((card) => <li key={`${card.name}:${card.imageUrl}`}><button type="button" aria-pressed={selection?.imageUrl === card.imageUrl} onClick={() => onChange(card)} className={`w-full overflow-hidden rounded-xl border text-left transition-colors ${selection?.imageUrl === card.imageUrl ? 'border-primary ring-2 ring-primary/40' : 'border-border hover:border-primary'}`}><img src={card.imageUrl} alt="" loading="lazy" className="h-24 w-full object-cover" /><span className="block truncate px-2 py-2 text-xs font-semibold">{card.name}</span></button></li>)}</ul>}
  </section>;
}
