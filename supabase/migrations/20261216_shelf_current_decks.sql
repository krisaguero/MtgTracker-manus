-- Current-deck shelf: intentionally independent of any prior public-decks migration.
-- Apply only after review. No service-role access is needed by the browser.
create extension if not exists pgcrypto;

create table if not exists public.shelf_current_deck_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null default 'My current decks',
  is_public boolean not null default false,
  rpg_archetype text not null default 'Mardu',
  share_collection_stats boolean not null default false,
  collection_total_copies integer not null default 0,
  collection_unique_names integer not null default 0,
  share_precon_achievements boolean not null default false,
  precon_total_units integer not null default 0,
  precon_mardu_units integer not null default 0,
  precon_abzan_units integer not null default 0,
  profile_card_name text,
  profile_card_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shelf_current_deck_profiles_display_name_length check (char_length(display_name) between 1 and 80),
  constraint shelf_current_deck_profiles_rpg_archetype check (rpg_archetype = any(array['Mardu','Abzan','Jeskai','Sultai','Temur','Esper','Grixis','Jund','Naya','Bant','Five-Color'])),
  constraint shelf_current_deck_profiles_collection_stats_nonnegative check (collection_total_copies between 0 and 2147483647 and collection_unique_names between 0 and 2147483647),
  constraint shelf_current_deck_profiles_precon_stats_nonnegative check (precon_total_units between 0 and 2147483647 and precon_mardu_units between 0 and 2147483647 and precon_abzan_units between 0 and 2147483647),
  constraint shelf_current_deck_profiles_card_art_name_length check (profile_card_name is null or char_length(profile_card_name) between 1 and 160),
  constraint shelf_current_deck_profiles_card_art_scryfall_url check (profile_card_image_url is null or (char_length(profile_card_image_url) <= 1000 and profile_card_image_url like 'https://cards.scryfall.io/%')),
  constraint shelf_current_deck_profiles_card_art_pair check ((profile_card_name is null) = (profile_card_image_url is null))
);

create table if not exists public.shelf_current_decks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.shelf_current_deck_profiles(id) on delete cascade,
  title text not null,
  format text not null,
  commander text,
  decklist_text text not null default '',
  is_featured boolean not null default false,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shelf_current_decks_title_length check (char_length(title) between 1 and 160),
  constraint shelf_current_decks_format_length check (char_length(format) between 1 and 80),
  constraint shelf_current_decks_commander_length check (commander is null or char_length(commander) <= 160),
  constraint shelf_current_decks_decklist_length check (char_length(decklist_text) <= 50000)
);
create index if not exists shelf_current_decks_profile_created_idx
  on public.shelf_current_decks(profile_id, created_at);

create or replace function public.touch_shelf_current_deck_updated_at()
returns trigger language plpgsql security invoker set search_path = pg_catalog, public as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.touch_shelf_current_deck_updated_at() from public, anon, authenticated;
drop trigger if exists shelf_current_deck_profiles_touch on public.shelf_current_deck_profiles;
create trigger shelf_current_deck_profiles_touch before update on public.shelf_current_deck_profiles
for each row execute function public.touch_shelf_current_deck_updated_at();
drop trigger if exists shelf_current_decks_touch on public.shelf_current_decks;
create trigger shelf_current_decks_touch before update on public.shelf_current_decks
for each row execute function public.touch_shelf_current_deck_updated_at();

create or replace function public.enforce_shelf_current_deck_limit()
returns trigger language plpgsql security invoker set search_path = pg_catalog, public as $$
begin
  if (select count(*) from public.shelf_current_decks where profile_id = new.profile_id and id <> coalesce(new.id, gen_random_uuid())) >= 25 then
    raise exception 'A current-deck shelf can contain at most 25 decks';
  end if;
  return new;
end;
$$;
revoke all on function public.enforce_shelf_current_deck_limit() from public, anon, authenticated;
drop trigger if exists shelf_current_decks_limit on public.shelf_current_decks;
create trigger shelf_current_decks_limit before insert on public.shelf_current_decks
for each row execute function public.enforce_shelf_current_deck_limit();

alter table public.shelf_current_deck_profiles enable row level security;
alter table public.shelf_current_deck_profiles force row level security;
alter table public.shelf_current_decks enable row level security;
alter table public.shelf_current_decks force row level security;
revoke all on table public.shelf_current_deck_profiles from public, anon;
revoke all on table public.shelf_current_decks from public, anon;
grant select, insert, update, delete on table public.shelf_current_deck_profiles to authenticated;
grant select, insert, update, delete on table public.shelf_current_decks to authenticated;

drop policy if exists shelf_current_deck_profiles_owner_select on public.shelf_current_deck_profiles;
create policy shelf_current_deck_profiles_owner_select on public.shelf_current_deck_profiles for select to authenticated
using (owner_id = auth.uid());
drop policy if exists shelf_current_deck_profiles_owner_insert on public.shelf_current_deck_profiles;
create policy shelf_current_deck_profiles_owner_insert on public.shelf_current_deck_profiles for insert to authenticated
with check (owner_id = auth.uid());
drop policy if exists shelf_current_deck_profiles_owner_update on public.shelf_current_deck_profiles;
create policy shelf_current_deck_profiles_owner_update on public.shelf_current_deck_profiles for update to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists shelf_current_deck_profiles_owner_delete on public.shelf_current_deck_profiles;
create policy shelf_current_deck_profiles_owner_delete on public.shelf_current_deck_profiles for delete to authenticated
using (owner_id = auth.uid());

drop policy if exists shelf_current_decks_owner_select on public.shelf_current_decks;
create policy shelf_current_decks_owner_select on public.shelf_current_decks for select to authenticated
using (exists (select 1 from public.shelf_current_deck_profiles p where p.id = profile_id and p.owner_id = auth.uid()));
drop policy if exists shelf_current_decks_owner_insert on public.shelf_current_decks;
create policy shelf_current_decks_owner_insert on public.shelf_current_decks for insert to authenticated
with check (exists (select 1 from public.shelf_current_deck_profiles p where p.id = profile_id and p.owner_id = auth.uid()));
drop policy if exists shelf_current_decks_owner_update on public.shelf_current_decks;
create policy shelf_current_decks_owner_update on public.shelf_current_decks for update to authenticated
using (exists (select 1 from public.shelf_current_deck_profiles p where p.id = profile_id and p.owner_id = auth.uid()))
with check (exists (select 1 from public.shelf_current_deck_profiles p where p.id = profile_id and p.owner_id = auth.uid()));
drop policy if exists shelf_current_decks_owner_delete on public.shelf_current_decks;
create policy shelf_current_decks_owner_delete on public.shelf_current_decks for delete to authenticated
using (exists (select 1 from public.shelf_current_deck_profiles p where p.id = profile_id and p.owner_id = auth.uid()));

create or replace function public.get_public_current_deck_profile(p_profile_id uuid)
returns table (
  id uuid,
  display_name text,
  rpg_archetype text,
  collection_total_copies integer,
  collection_unique_names integer,
  precon_total_units integer,
  precon_mardu_units integer,
  precon_abzan_units integer,
  profile_card_name text,
  profile_card_image_url text,
  decks jsonb
)
language sql stable security definer set search_path = pg_catalog, public as $$
  select p.id, p.display_name, p.rpg_archetype,
    case when p.share_collection_stats then p.collection_total_copies else null end,
    case when p.share_collection_stats then p.collection_unique_names else null end,
    case when p.share_precon_achievements then p.precon_total_units else null end,
    case when p.share_precon_achievements then p.precon_mardu_units else null end,
    case when p.share_precon_achievements then p.precon_abzan_units else null end,
    p.profile_card_name,
    p.profile_card_image_url,
    coalesce(jsonb_agg(jsonb_build_object(
      'id', d.id,
      'title', d.title,
      'format', d.format,
      'commander', d.commander,
      'decklist_text', d.decklist_text
    ) order by d.created_at) filter (where d.id is not null), '[]'::jsonb) as decks
  from public.shelf_current_deck_profiles p
  left join public.shelf_current_decks d
    on d.profile_id = p.id and d.is_public = true and d.is_featured = true
  where p.id = p_profile_id and p.is_public = true
  group by p.id, p.display_name;
$$;
revoke all on function public.get_public_current_deck_profile(uuid) from public, authenticated;
grant execute on function public.get_public_current_deck_profile(uuid) to anon;
grant execute on function public.get_public_current_deck_profile(uuid) to authenticated;
