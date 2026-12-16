import { useEffect, useState } from 'react';
import { Link, useParams } from 'wouter';
import { loadPublicCurrentDeckProfile, type PublicCurrentDeckProfile } from '@/lib/shelfCurrentDecks';
import { collectionLevel } from '@/lib/shelfRpgStats';

export default function PublicDeckProfile() {
  const params = useParams<{ profileId?: string }>();
  const [profile, setProfile] = useState<PublicCurrentDeckProfile | null>(null);
  const [status, setStatus] = useState('Loading public deck profile…');
  useEffect(() => {
    let active = true;
    if (!params.profileId) { setStatus('This public profile link is incomplete.'); return () => { active = false; }; }
    void loadPublicCurrentDeckProfile(params.profileId).then((value) => { if (active) { setProfile(value); setStatus(''); } }).catch((error) => { if (active) setStatus(error instanceof Error ? error.message : 'This public deck profile is unavailable.'); });
    return () => { active = false; };
  }, [params.profileId]);

  const sharedPreconTotal = profile?.precon_total_units ?? 0;
  const sharedDeckCount = profile?.decks.length ?? 0;
  return <main className="mx-auto min-h-[75vh] max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl">
      {profile && <div className="relative h-44 sm:h-64"><img src={profile.profile_card_image_url ?? "/images/rpg-profile-banner.webp"} alt={profile.profile_card_name ? `${profile.profile_card_name} legendary card artwork banner` : "Fantasy archive keeper over a magical battlefield at dusk"} className="h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/25 to-transparent" /><div className="absolute bottom-5 left-5 right-5 text-white sm:bottom-8 sm:left-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-200">Player campaign · featured profile</p><p className="mt-1 text-sm text-white/80">{profile.rpg_archetype} path</p></div></div>}
      <div className="p-5 sm:p-9">
        {profile ? <>
          <section className="flex flex-wrap items-end gap-4" aria-label="RPG player identity"><img src={profile.profile_card_image_url ?? "/images/rpg-profile-avatar.webp"} alt={profile.profile_card_name ? `${profile.profile_card_name} card artwork avatar` : "Generated fantasy archive-keeper avatar"} className="-mt-16 h-24 w-24 rounded-full border-4 border-card object-cover shadow-xl sm:-mt-20 sm:h-32 sm:w-32" /><div className="min-w-0 flex-1 pb-1"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{profile.profile_card_name ? `Legendary card · ${profile.profile_card_name}` : "The Archive Keeper"}</p><h1 className="mt-1 break-words text-3xl font-black tracking-tight sm:text-4xl">{profile.display_name}</h1><p className="mt-1 text-sm text-muted-foreground">{profile.rpg_archetype} Strategist</p></div><div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-3 text-center"><span className="block text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Level</span><strong className="text-4xl font-black text-amber-800 dark:text-amber-200">{collectionLevel(sharedPreconTotal, sharedDeckCount)}</strong></div></section>
          <p className="mt-5 text-sm leading-6 text-muted-foreground">This profile shows only stats the player chose to share and decks explicitly featured and published. It never exposes card names from scans, full collection rows, trade inventory, email, or account identity.</p>
          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Shared RPG stats">
            <div className="rounded-xl border border-border bg-background p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Featured decks</span><strong className="mt-1 block text-2xl">{profile.decks.length}</strong></div>
            {profile.collection_total_copies !== null && <div className="rounded-xl border border-border bg-background p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Shared copies</span><strong className="mt-1 block text-2xl">{profile.collection_total_copies.toLocaleString()}</strong></div>}
            {profile.collection_unique_names !== null && <div className="rounded-xl border border-border bg-background p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Unique names</span><strong className="mt-1 block text-2xl">{profile.collection_unique_names.toLocaleString()}</strong></div>}
            {profile.precon_total_units !== null && <div className="rounded-xl border border-border bg-background p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Precon units</span><strong className="mt-1 block text-2xl">{profile.precon_total_units}</strong></div>}
          </section>
          {(profile.precon_mardu_units !== null || profile.precon_abzan_units !== null) && <section className="mt-5 grid gap-3 sm:grid-cols-2" aria-label="Shared precon achievements">
            {profile.precon_mardu_units !== null && <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">Mardu Vanguard</span><strong className="mt-1 block text-2xl">{profile.precon_mardu_units} units</strong></div>}
            {profile.precon_abzan_units !== null && <div className="rounded-xl border border-emerald-700/30 bg-emerald-700/5 p-4"><span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">Abzan Bastion</span><strong className="mt-1 block text-2xl">{profile.precon_abzan_units} units</strong></div>}
          </section>}
          <div className="mt-8 grid gap-4 sm:grid-cols-2">{profile.decks.length ? profile.decks.map((deck) => <article key={deck.id} className="rounded-2xl border border-border bg-background p-5"><p className="text-[10px] font-bold uppercase tracking-wider text-primary">Featured current deck</p><h2 className="mt-2 text-xl font-bold">{deck.title}</h2><p className="mt-1 text-xs text-muted-foreground">{deck.format}{deck.commander ? ` · Commander: ${deck.commander}` : ''}</p><pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-muted/50 p-3 font-mono text-xs leading-5">{deck.decklist_text || 'No decklist text published.'}</pre></article>) : <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">No current decks have been published.</p>}</div>
        </> : <div role="status" className="m-6 rounded-xl border border-border bg-muted/40 p-4 text-sm leading-6">{status}</div>}
        <Link href="/" className="mt-8 inline-block text-sm font-medium text-primary underline">Return home</Link>
      </div>
    </div>
  </main>;
}
