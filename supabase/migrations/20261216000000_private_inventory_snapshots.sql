begin;

-- Ensure raw CSV objects remain in a private Supabase Storage bucket.
insert into storage.buckets (id, name, public)
values ('mtg-inventory-sources', 'mtg-inventory-sources', false)
on conflict (id) do update set public = false;

create table if not exists public.mtg_inventory_snapshots (
  id uuid primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'staging' check (status in ('staging', 'active', 'archived')),
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

alter table public.mtg_inventory_imports add column if not exists snapshot_id uuid;
alter table public.mtg_inventory_cards add column if not exists snapshot_id uuid;

-- Preserve the existing complete pair as the initial active snapshot. Incomplete legacy imports stay staged.
with owner_ids as (
  select owner_id from public.mtg_inventory_imports
  union
  select owner_id from public.mtg_inventory_cards
), import_stats as (
  select owner_id, count(*) as import_count,
         coalesce(bool_and(status = 'complete'), false) as imports_complete
  from public.mtg_inventory_imports
  group by owner_id
), card_stats as (
  select owner_id, count(*) as card_count
  from public.mtg_inventory_cards
  group by owner_id
), owner_stats as (
  select owners.owner_id, coalesce(import_stats.import_count, 0) as import_count,
         coalesce(import_stats.imports_complete, false) as imports_complete,
         coalesce(card_stats.card_count, 0) as card_count
  from owner_ids owners
  left join import_stats on import_stats.owner_id = owners.owner_id
  left join card_stats on card_stats.owner_id = owners.owner_id
)
insert into public.mtg_inventory_snapshots (id, owner_id, status)
select md5(owner_id::text)::uuid,
       owner_id,
       case when import_count = 2 and imports_complete and card_count > 0 then 'active' else 'staging' end
from owner_stats
on conflict (id) do nothing;

update public.mtg_inventory_imports as imports
set snapshot_id = snapshots.id
from public.mtg_inventory_snapshots as snapshots
where snapshots.owner_id = imports.owner_id
  and imports.snapshot_id is null;

update public.mtg_inventory_cards as cards
set snapshot_id = snapshots.id
from public.mtg_inventory_snapshots as snapshots
where snapshots.owner_id = cards.owner_id
  and cards.snapshot_id is null;

alter table public.mtg_inventory_imports alter column snapshot_id set not null;
alter table public.mtg_inventory_cards alter column snapshot_id set not null;

alter table public.mtg_inventory_imports
  drop constraint if exists mtg_inventory_imports_owner_id_source_hash_key;
alter table public.mtg_inventory_cards
  drop constraint if exists mtg_inventory_cards_owner_id_identity_key_key;

alter table public.mtg_inventory_imports
  add constraint mtg_inventory_imports_snapshot_source_hash_key unique (snapshot_id, source_hash);
alter table public.mtg_inventory_cards
  add constraint mtg_inventory_cards_snapshot_identity_key_key unique (snapshot_id, identity_key);
alter table public.mtg_inventory_imports
  add constraint mtg_inventory_imports_snapshot_owner_fk
  foreign key (snapshot_id, owner_id)
  references public.mtg_inventory_snapshots (id, owner_id) on delete cascade;
alter table public.mtg_inventory_cards
  add constraint mtg_inventory_cards_snapshot_owner_fk
  foreign key (snapshot_id, owner_id)
  references public.mtg_inventory_snapshots (id, owner_id) on delete cascade;

create index if not exists mtg_inventory_snapshots_owner_status_idx
  on public.mtg_inventory_snapshots (owner_id, status);
create index if not exists mtg_inventory_imports_snapshot_idx
  on public.mtg_inventory_imports (snapshot_id);
create index if not exists mtg_inventory_cards_snapshot_idx
  on public.mtg_inventory_cards (snapshot_id);
create unique index if not exists mtg_inventory_snapshots_one_active_per_owner_idx
  on public.mtg_inventory_snapshots (owner_id) where status = 'active';

alter table public.mtg_inventory_snapshots enable row level security;
alter table public.mtg_inventory_snapshots force row level security;
revoke all on table public.mtg_inventory_snapshots from anon, public, authenticated;
grant select, insert on table public.mtg_inventory_snapshots to authenticated;
drop policy if exists "owners read inventory snapshots" on public.mtg_inventory_snapshots;
create policy "owners read inventory snapshots"
  on public.mtg_inventory_snapshots for select to authenticated
  using (auth.uid() = owner_id);
drop policy if exists "owners create staging inventory snapshots" on public.mtg_inventory_snapshots;
create policy "owners create staging inventory snapshots"
  on public.mtg_inventory_snapshots for insert to authenticated
  with check (auth.uid() = owner_id and status = 'staging');

create or replace function public.activate_mtg_inventory_snapshot(p_snapshot_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_owner_id uuid := auth.uid();
  v_import_count integer;
  v_all_complete boolean;
begin
  if v_owner_id is null then
    raise exception 'Authentication required';
  end if;

  perform 1
  from public.mtg_inventory_snapshots
  where id = p_snapshot_id and owner_id = v_owner_id
  for update;
  if not found then
    raise exception 'Snapshot not found for this account';
  end if;

  select count(*), coalesce(bool_and(status = 'complete'), false)
  into v_import_count, v_all_complete
  from public.mtg_inventory_imports
  where snapshot_id = p_snapshot_id and owner_id = v_owner_id;
  if v_import_count <> 2 or not v_all_complete then
    raise exception 'Snapshot must have two verified source imports';
  end if;

  if not exists (
    select 1 from public.mtg_inventory_cards
    where snapshot_id = p_snapshot_id and owner_id = v_owner_id
  ) then
    raise exception 'Snapshot has no verified inventory cards';
  end if;

  update public.mtg_inventory_snapshots
  set status = 'archived'
  where owner_id = v_owner_id and status = 'active' and id <> p_snapshot_id;

  update public.mtg_inventory_snapshots
  set status = 'active'
  where id = p_snapshot_id and owner_id = v_owner_id;
end;
$$;

revoke all on function public.activate_mtg_inventory_snapshot(uuid) from public, anon;
grant execute on function public.activate_mtg_inventory_snapshot(uuid) to authenticated;

commit;
