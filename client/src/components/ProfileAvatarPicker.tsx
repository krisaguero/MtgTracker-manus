import { useState } from 'react';
import { Link2, Sparkles } from 'lucide-react';
import { SECRET_LAIR_AVATARS, scryfallArtUrl, type ProfileAvatarChoice } from '@/data/decktuneAvatars';

export function ProfileAvatarPicker({ value, onChange }: { value: ProfileAvatarChoice; onChange: (next: ProfileAvatarChoice) => void }) {
  const [cardName, setCardName] = useState('');
  const trimmed = cardName.trim();

  return (
    <div className="border-2 border-border bg-card p-4">
      <p className="font-mono text-[10px] font-black uppercase tracking-widest text-primary">Public handle avatar</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">Pick a custom Secret Lair avatar or use Magic card art from Scryfall. Only the image and handle are shown publicly.</p>
      {value ? (
        <div className="mt-3 flex items-center gap-3 border border-border bg-background p-3">
          <img src={value.src} alt={`${value.label} avatar preview`} className="h-14 w-14 rounded-full border-2 border-border object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{value.label}</p>
            <p className="font-mono text-[10px] uppercase text-muted-foreground">{value.kind === 'card-art' ? 'Magic card art' : 'Secret Lair avatar'}</p>
          </div>
          <button type="button" onClick={() => onChange(null)} className="ml-auto min-h-9 border border-border px-2 text-xs font-semibold hover:border-primary">Clear</button>
        </div>
      ) : null}
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {SECRET_LAIR_AVATARS.map((avatar) => {
          const active = value?.kind === 'secret-lair' && value.id === avatar.id;
          return (
            <button
              key={avatar.id}
              type="button"
              onClick={() => onChange({ kind: 'secret-lair', id: avatar.id, label: avatar.label, src: avatar.src })}
              aria-pressed={active}
              title={`${avatar.label} (${avatar.theme})`}
              className={`flex min-h-11 flex-col items-center gap-1 border-2 p-1 text-center transition-colors ${active ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary'}`}
            >
              <img src={avatar.src} alt={`${avatar.label} avatar`} className="h-12 w-12 rounded-full border border-border object-cover" loading="lazy" />
              <span className="w-full truncate font-mono text-[9px] font-bold uppercase">{avatar.label}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="flex-1 text-xs font-semibold">
          Or type a Magic card name
          <input
            value={cardName}
            onChange={(event) => setCardName(event.target.value)}
            placeholder="Example: Sol Ring"
            className="mt-1 block min-h-10 w-full border border-border bg-background px-3 text-sm"
          />
        </label>
        <button
          type="button"
          disabled={!trimmed}
          onClick={() => onChange({ kind: 'card-art', label: trimmed, src: scryfallArtUrl(trimmed) })}
          className="inline-flex min-h-10 items-center justify-center gap-2 border-2 border-primary px-3 py-2 font-mono text-[10px] font-black uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
        >
          <Link2 className="h-4 w-4" /> Use card art
        </button>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Sparkles className="h-3 w-3 text-primary" /> Card art comes from Scryfall and stays the property of Wizards of the Coast and the credited artist.</p>
    </div>
  );
}
