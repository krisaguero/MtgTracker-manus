import { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ShelfLegendaryArtPicker, type ShelfLegendaryArtSelection } from '@/components/ShelfLegendaryArtPicker';
import { ProfileAvatarPicker } from '@/components/ProfileAvatarPicker';
import {
  createCurrentDeck,
  deleteCurrentDeck,
  getSupabasePublicConfig,
  loadMyCurrentDecks,
  updateCurrentDeck,
  updateMyCurrentDeckProfile,
  validateShelfCurrentDeckInput,
  type ShelfCurrentDeck,
  type ShelfCurrentDeckDependencies,
  type ShelfCurrentDeckInput,
  type ShelfCurrentDeckProfile,
} from '@/lib/shelfCurrentDecks';
import { collectionLevel, RPG_ARCHETYPES, type RpgArchetype, type ShelfCollectionStats, type ShelfPreconAchievements } from '@/lib/shelfRpgStats';
import { ShelfDeckPlanner } from '@/components/ShelfDeckPlanner';
import { defaultShelfDeckCatalog, parseShelfDecklist, type ShelfDeckCatalog, type ShelfOwnedMap } from '@/lib/shelfDeckPlanner';

const emptyForm: ShelfCurrentDeckInput = { title: '', format: '', commander: '', decklistText: '', isFeatured: false, isPublic: false };
function toForm(deck: ShelfCurrentDeck): ShelfCurrentDeckInput { return { title: deck.title, format: deck.format, commander: deck.commander ?? '', decklistText: deck.decklist_text, isFeatured: deck.is_featured, isPublic: deck.is_public }; }
export interface ShelfCurrentDecksProps { dependencies?: ShelfCurrentDeckDependencies; collectionStats: ShelfCollectionStats | null; preconAchievements: ShelfPreconAchievements; ownedMap: ShelfOwnedMap; }
export function ShelfCurrentDecks({ dependencies, collectionStats, preconAchievements, ownedMap }: ShelfCurrentDecksProps) {
  const [profile, setProfile] = useState<ShelfCurrentDeckProfile | null>(null);
  const [decks, setDecks] = useState<ShelfCurrentDeck[]>([]);
  const [form, setForm] = useState<ShelfCurrentDeckInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('My current decks');
  const [isPublic, setIsPublic] = useState(false);
  const [archetype, setArchetype] = useState<RpgArchetype>('Mardu');
  const [shareCollectionStats, setShareCollectionStats] = useState(false);
  const [sharePreconAchievements, setSharePreconAchievements] = useState(false);
  const [profileArt, setProfileArt] = useState<ShelfLegendaryArtSelection | null>(null);
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const config = getSupabasePublicConfig();
  const plannerCatalog = useMemo<ShelfDeckCatalog>(() => {
    const savedDecks = decks.flatMap((deck) => {
      const cards = parseShelfDecklist(deck.decklist_text);
      return cards.length ? [{ id: `current-${deck.id}`, title: `My deck · ${deck.title}`, cards, sourceLabel: 'Saved current deck' }] : [];
    });
    return [...defaultShelfDeckCatalog(), ...savedDecks];
  }, [decks]);
  async function refresh() {
    setBusy(true); setStatus(null);
    try { const result = await loadMyCurrentDecks(config, dependencies); setProfile(result.profile); setDecks(result.decks); setDisplayName(result.profile.display_name); setIsPublic(result.profile.is_public); setArchetype(result.profile.rpg_archetype); setShareCollectionStats(result.profile.share_collection_stats); setSharePreconAchievements(result.profile.share_precon_achievements); setProfileArt(result.profile.profile_card_name && result.profile.profile_card_image_url ? { name: result.profile.profile_card_name, imageUrl: result.profile.profile_card_image_url } : null); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Could not load current decks.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { void refresh(); }, []);
  function updateField<K extends keyof ShelfCurrentDeckInput>(key: K, value: ShelfCurrentDeckInput[K]) { setForm((current) => ({ ...current, [key]: value })); }
  async function saveProfile() {
    setBusy(true); setStatus(null);
    try { const saved = await updateMyCurrentDeckProfile({ displayName, isPublic, archetype, shareCollectionStats, collectionTotalCopies: collectionStats?.totalCopies ?? 0, collectionUniqueNames: collectionStats?.uniqueNames ?? 0, sharePreconAchievements, preconTotalUnits: preconAchievements.total, preconMarduUnits: preconAchievements.mardu, preconAbzanUnits: preconAchievements.abzan, profileCardName: profileArt?.name ?? null, profileCardImageUrl: profileArt?.imageUrl ?? null }, config, dependencies); setProfile(saved); setStatus(saved.is_public ? 'Profile saved. Only selected aggregate stats and featured decks are public.' : 'Your profile is private.'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Could not update profile privacy.'); } finally { setBusy(false); }
  }
  async function saveDeck(event: React.FormEvent) {
    event.preventDefault(); if (!profile) return;
    setBusy(true); setStatus(null);
    try {
      const clean = validateShelfCurrentDeckInput(form);
      const saved = editingId ? await updateCurrentDeck(editingId, clean, config, dependencies) : await createCurrentDeck(clean, profile.id, config, dependencies);
      setDecks((current) => editingId ? current.map((deck) => deck.id === saved.id ? saved : deck) : [...current, saved]); setForm(emptyForm); setEditingId(null); setStatus('Current deck saved.');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not save current deck.'); } finally { setBusy(false); }
  }
  async function removeDeck(deck: ShelfCurrentDeck) {
    if (!window.confirm(`Delete “${deck.title}”?`)) return;
    setBusy(true); setStatus(null);
    try { await deleteCurrentDeck(deck.id, config, dependencies); setDecks((current) => current.filter((item) => item.id !== deck.id)); setStatus('Current deck deleted.'); }
    catch (error) { setStatus(error instanceof Error ? error.message : 'Could not delete current deck.'); } finally { setBusy(false); }
  }
  const publicLink = profile?.is_public && typeof window !== 'undefined' && profile ? `${window.location.origin}/profile/decks/${profile.id}` : null;
  return <section className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-7" aria-labelledby="current-decks-heading">
    <header><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">My Shelf · current decks</p><h2 id="current-decks-heading" className="mt-2 text-2xl font-bold">Player profile &amp; current decks</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">A game-like character sheet for your collection journey. Raw scans and individual card holdings stay private; decklists appear publicly only when you feature them.</p></header>
    {status && <p role="status" className="rounded-xl border border-border bg-muted/40 p-3 text-sm leading-6">{status}</p>}
    <section className="overflow-hidden rounded-2xl border border-primary/30 bg-card shadow-sm" aria-label="RPG collection character sheet">
      <div className="relative h-36 overflow-hidden sm:h-48"><img src={profileArt?.imageUrl ?? "/images/rpg-profile-banner.webp"} alt={profileArt ? `${profileArt.name} card art banner` : "A fantasy archive keeper overlooking a glowing battlefield at dusk"} className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-transparent" /><div className="absolute inset-y-0 left-0 flex max-w-[75%] flex-col justify-center px-5 text-white sm:px-8"><span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-200">Collection campaign</span><h3 className="mt-1 text-xl font-black sm:text-3xl">The Archive Keeper</h3><p className="mt-1 text-xs text-white/80 sm:text-sm">Deck strategist · {archetype} path</p></div></div>
        <div className="grid gap-5 p-4 sm:grid-cols-[auto_1fr] sm:p-6">
        <img src={profileArt?.imageUrl ?? "/images/rpg-profile-avatar.webp"} alt={profileArt ? `${profileArt.name} card artwork` : "Generated fantasy archive-keeper avatar"} className="-mt-12 h-20 w-20 rounded-full border-4 border-card object-cover shadow-lg sm:-mt-14 sm:h-28 sm:w-28" />
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Player class</p><h3 className="text-2xl font-black">{archetype} Strategist</h3><p className="text-xs text-muted-foreground">Your chosen color identity, not inferred from private scans.</p></div><div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center"><span className="block text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Level</span><strong className="text-3xl font-black text-amber-800 dark:text-amber-200">{collectionLevel(preconAchievements.total, decks.length)}</strong><span className="block text-[10px] text-muted-foreground">per 3 precons/decks</span></div></div>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-background p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Scanned copies</span><strong className="mt-1 block text-xl">{collectionStats ? collectionStats.totalCopies.toLocaleString() : '—'}</strong><span className="text-[10px] text-muted-foreground">private aggregate</span></div>
          <div className="rounded-xl border border-border bg-background p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Unique names</span><strong className="mt-1 block text-xl">{collectionStats ? collectionStats.uniqueNames.toLocaleString() : '—'}</strong><span className="text-[10px] text-muted-foreground">private aggregate</span></div>
          <div className="rounded-xl border border-border bg-background p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Owned precons</span><strong className="mt-1 block text-xl">{preconAchievements.total}</strong><span className="text-[10px] text-muted-foreground">browser-local markers</span></div>
          <div className="rounded-xl border border-border bg-background p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Current decks</span><strong className="mt-1 block text-xl">{decks.length}</strong><span className="text-[10px] text-muted-foreground">account-backed shelf</span></div>
        </div>
        <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background p-3"><div className="flex justify-between gap-2"><strong className="text-sm">Mardu Vanguard</strong><span className="text-xs font-mono text-muted-foreground">{preconAchievements.mardu}/3</span></div><p className="mt-1 text-[11px] text-muted-foreground">Three declared Mardu precon units unlock the achievement.</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-rose-600" style={{ width: `${Math.min(100, (preconAchievements.mardu / 3) * 100)}%` }} /></div></div>
          <div className="rounded-xl border border-border bg-background p-3"><div className="flex justify-between gap-2"><strong className="text-sm">Abzan Bastion</strong><span className="text-xs font-mono text-muted-foreground">{preconAchievements.abzan}/3</span></div><p className="mt-1 text-[11px] text-muted-foreground">Three declared Abzan precon units unlock the achievement.</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-emerald-700" style={{ width: `${Math.min(100, (preconAchievements.abzan / 3) * 100)}%` }} /></div></div>
        </div>
        <p className="text-[11px] leading-5 text-muted-foreground sm:col-span-2">Level = 1 + one level per three declared precon units plus saved current decks. Precon markers are browser-local and self-declared; only aggregate counts are shared if you opt in below.</p>
      </div>
    </section>
    <div className="grid gap-4 rounded-xl border border-border bg-background p-4 sm:grid-cols-[1fr_auto] sm:items-end">
      <label className="grid gap-1 text-sm font-medium">Public-safe display name<input value={displayName} maxLength={80} onChange={(event) => setDisplayName(event.target.value)} className="min-h-11 rounded-lg border border-border bg-card px-3 font-normal" /></label>
      <label className="grid min-h-11 gap-1 text-sm font-medium">RPG color identity<select value={archetype} onChange={(event) => setArchetype(event.target.value as RpgArchetype)} className="min-h-11 rounded-lg border border-border bg-card px-3 font-normal">{RPG_ARCHETYPES.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} /> Make my profile public</label>
      <div className="grid gap-2 text-sm sm:col-span-2 sm:grid-cols-2"><label className="flex items-start gap-2 rounded-lg border border-border p-3"><input type="checkbox" checked={shareCollectionStats} onChange={(event) => setShareCollectionStats(event.target.checked)} /><span><strong>Share broad collection stats</strong><span className="block text-xs text-muted-foreground">Publishes only total copies and unique-name count. Never card names, scans, or deck ownership matches.</span></span></label><label className="flex items-start gap-2 rounded-lg border border-border p-3"><input type="checkbox" checked={sharePreconAchievements} onChange={(event) => setSharePreconAchievements(event.target.checked)} /><span><strong>Share precon achievements</strong><span className="block text-xs text-muted-foreground">Publishes total, Mardu, and Abzan precon-unit counts from this browser’s checklist. Never the precon list.</span></span></label></div>
      <div className="sm:col-span-2"><ShelfLegendaryArtPicker selection={profileArt} onChange={setProfileArt} /></div>
      <div className="sm:col-span-2"><ProfileAvatarPicker value={profileArt ? { kind: profileArt.imageUrl.includes('/avatars/') ? 'secret-lair' : 'card-art', id: profileArt.name, label: profileArt.name, src: profileArt.imageUrl } : null} onChange={(choice) => setProfileArt(choice ? { name: choice.label, imageUrl: choice.src } : null)} /></div>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-3"><Button type="button" onClick={() => void saveProfile()} disabled={busy}>Save profile privacy</Button>{publicLink && <><a href={publicLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary underline"><ExternalLink size={15} /> View public profile</a><button type="button" className="inline-flex items-center gap-1 text-sm text-muted-foreground" onClick={() => void navigator.clipboard?.writeText(publicLink)}><Copy size={15} /> Copy link</button></>}</div>
    </div>
    {decks.length > 0 && <ShelfDeckPlanner ownedMap={ownedMap} catalog={plannerCatalog} />}
    <form onSubmit={saveDeck} className="space-y-4 rounded-xl border border-primary/30 bg-primary/5 p-4" aria-label={editingId ? 'Edit current deck' : 'Add current deck'}>
      <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm font-medium">Deck title<input required maxLength={160} value={form.title} onChange={(event) => updateField('title', event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3 font-normal" /></label><label className="grid gap-1 text-sm font-medium">Format<input required maxLength={80} value={form.format} onChange={(event) => updateField('format', event.target.value)} placeholder="Commander, Modern…" className="min-h-11 rounded-lg border border-border bg-background px-3 font-normal" /></label></div>
      <label className="grid gap-1 text-sm font-medium">Commander (optional)<input maxLength={160} value={form.commander ?? ''} onChange={(event) => updateField('commander', event.target.value)} className="min-h-11 rounded-lg border border-border bg-background px-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-medium">Manually authored decklist text<textarea required maxLength={50000} value={form.decklistText} onChange={(event) => updateField('decklistText', event.target.value)} rows={8} className="rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm font-normal" /></label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.isPublic && form.isFeatured} onChange={(event) => { updateField('isPublic', event.target.checked); updateField('isFeatured', event.target.checked); }} /><span><strong>Feature and publish this deck</strong><span className="block text-xs font-normal text-muted-foreground">Requires the profile to be public. Both gates are explicit and off by default.</span></span></label>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy || !profile}><Plus size={16} /> {editingId ? 'Save changes' : 'Add current deck'}</Button>{editingId && <Button type="button" variant="outline" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</Button>}</div>
    </form>
    <div className="space-y-3">{busy && !decks.length ? <p className="text-sm text-muted-foreground">Loading your private shelf…</p> : decks.length ? decks.map((deck) => <article key={deck.id} className="rounded-xl border border-border bg-background p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">{deck.title}</h3><p className="mt-1 text-xs text-muted-foreground">{deck.format}{deck.commander ? ` · ${deck.commander}` : ''}</p></div><span className="rounded-full bg-muted px-2 py-1 text-[11px]">{deck.is_public && deck.is_featured ? 'Featured + published' : 'Private'}</span></div><div className="mt-3 flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => { setEditingId(deck.id); setForm(toForm(deck)); }}><Pencil size={14} /> Edit</Button><Button type="button" size="sm" variant="outline" onClick={() => void removeDeck(deck)}><Trash2 size={14} /> Delete</Button></div></article>) : <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">No current decks yet. Add one above; it stays private until both profile and deck publishing are opted in.</p>}</div>
  </section>;
}
export default ShelfCurrentDecks;
