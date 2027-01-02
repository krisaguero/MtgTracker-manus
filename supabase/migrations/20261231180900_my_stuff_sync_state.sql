-- DRAFT ONLY: owner review is required before any live migration or sync.
-- This table stores only the validated My Stuff DTO. It is not a workspace backup.
create or replace function public.is_valid_my_stuff_payload(p_payload jsonb)
returns boolean
language plpgsql
immutable
security invoker
set search_path = pg_catalog
as $$
declare
  item jsonb;
  build_row jsonb;
  card_row jsonb;
  candidate text;
  quantity_text text;
  seen_names text[] := array[]::text[];
  seen_ids text[] := array[]::text[];
  seen_value text;
begin
  if p_payload is null or pg_catalog.jsonb_typeof(p_payload) <> 'object' then
    return false;
  end if;
  if not (p_payload ?& array['commanderNames', 'builds'])
     or (p_payload - array['commanderNames', 'builds']) <> '{}'::jsonb
     or pg_catalog.octet_length(p_payload::text) > 1000000
     or pg_catalog.jsonb_typeof(p_payload -> 'commanderNames') <> 'array'
     or pg_catalog.jsonb_typeof(p_payload -> 'builds') <> 'array'
     or pg_catalog.jsonb_array_length(p_payload -> 'commanderNames') > 200
     or pg_catalog.jsonb_array_length(p_payload -> 'builds') > 200 then
    return false;
  end if;

  for item in select value from pg_catalog.jsonb_array_elements(p_payload -> 'commanderNames') as values(value)
  loop
    if pg_catalog.jsonb_typeof(item) <> 'string' then
      return false;
    end if;
    candidate := pg_catalog.btrim(item #>> '{}');
    if candidate = '' or pg_catalog.length(candidate) > 300 then
      return false;
    end if;
    seen_value := pg_catalog.lower(candidate);
    if seen_value = any(seen_names) then
      return false;
    end if;
    seen_names := pg_catalog.array_append(seen_names, seen_value);
  end loop;

  for build_row in select value from pg_catalog.jsonb_array_elements(p_payload -> 'builds') as values(value)
  loop
    if pg_catalog.jsonb_typeof(build_row) <> 'object'
       or not (build_row ?& array['id', 'title', 'commander', 'status', 'cards'])
       or (build_row - array['id', 'title', 'commander', 'status', 'cards']) <> '{}'::jsonb then
      return false;
    end if;
    if pg_catalog.jsonb_typeof(build_row -> 'id') <> 'string'
       or pg_catalog.btrim(build_row ->> 'id') = '' or pg_catalog.length(build_row ->> 'id') > 120
       or pg_catalog.jsonb_typeof(build_row -> 'title') <> 'string'
       or pg_catalog.btrim(build_row ->> 'title') = '' or pg_catalog.length(build_row ->> 'title') > 300
       or pg_catalog.jsonb_typeof(build_row -> 'commander') <> 'string'
       or pg_catalog.btrim(build_row ->> 'commander') = '' or pg_catalog.length(build_row ->> 'commander') > 300
       or coalesce(build_row ->> 'status', '') not in ('complete', 'in_brewery')
       or pg_catalog.jsonb_typeof(build_row -> 'status') <> 'string' then
      return false;
    end if;
    candidate := build_row ->> 'id';
    if candidate = any(seen_ids) then
      return false;
    end if;
    seen_ids := pg_catalog.array_append(seen_ids, candidate);

    if pg_catalog.jsonb_typeof(build_row -> 'cards') <> 'array'
       or pg_catalog.jsonb_array_length(build_row -> 'cards') > 1000 then
      return false;
    end if;

    for card_row in select value from pg_catalog.jsonb_array_elements(build_row -> 'cards') as values(value)
    loop
      if pg_catalog.jsonb_typeof(card_row) <> 'object'
         or not (card_row ?& array['zone', 'name', 'quantity'])
         or (card_row - array['zone', 'name', 'quantity']) <> '{}'::jsonb
         or pg_catalog.jsonb_typeof(card_row -> 'zone') <> 'string'
         or coalesce(card_row ->> 'zone', '') not in ('main', 'sideboard', 'commander', 'maybeboard')
         or pg_catalog.jsonb_typeof(card_row -> 'name') <> 'string'
         or pg_catalog.btrim(card_row ->> 'name') = '' or pg_catalog.length(card_row ->> 'name') > 300
         or pg_catalog.jsonb_typeof(card_row -> 'quantity') <> 'number' then
        return false;
      end if;
      quantity_text := card_row ->> 'quantity';
      if quantity_text !~ '^[1-9][0-9]{0,5}$' or quantity_text::integer > 100000 then
        return false;
      end if;
    end loop;

  end loop;

  return true;
exception
  when others then
    return false;
end;
$$;

create or replace function public.bump_my_stuff_sync_revision()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog
as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

create table if not exists public.my_stuff_sync_state (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  schema_version smallint not null check (schema_version = 1),
  payload jsonb not null check (public.is_valid_my_stuff_payload(payload)),
  revision bigint not null default 1 check (revision > 0 and revision <= 9007199254740991),
  updated_at timestamptz not null default now()
);

create trigger my_stuff_sync_revision_before_update
  before update of payload on public.my_stuff_sync_state
  for each row execute function public.bump_my_stuff_sync_revision();

alter table public.my_stuff_sync_state enable row level security;
alter table public.my_stuff_sync_state force row level security;

revoke all on table public.my_stuff_sync_state from public, anon, authenticated;
grant select (owner_id, schema_version, payload, revision, updated_at)
  on table public.my_stuff_sync_state to authenticated;
grant insert (owner_id, schema_version, payload)
  on table public.my_stuff_sync_state to authenticated;
grant update (payload)
  on table public.my_stuff_sync_state to authenticated;

revoke all on function public.is_valid_my_stuff_payload(jsonb) from public, anon, authenticated;
grant execute on function public.is_valid_my_stuff_payload(jsonb) to authenticated;
revoke all on function public.bump_my_stuff_sync_revision() from public, anon, authenticated;
grant execute on function public.bump_my_stuff_sync_revision() to authenticated;

drop policy if exists my_stuff_sync_select_own on public.my_stuff_sync_state;
create policy my_stuff_sync_select_own
  on public.my_stuff_sync_state for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists my_stuff_sync_insert_own on public.my_stuff_sync_state;
create policy my_stuff_sync_insert_own
  on public.my_stuff_sync_state for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists my_stuff_sync_update_own on public.my_stuff_sync_state;
create policy my_stuff_sync_update_own
  on public.my_stuff_sync_state for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
