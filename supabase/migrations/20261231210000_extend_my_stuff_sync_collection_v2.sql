-- DRAFT ONLY: this migration extends PR #50's existing private My Stuff row.
-- Approved access matrix in the stacked PR plan:
--   authenticated owner: SELECT/INSERT/UPDATE/DELETE own row only
--   authenticated other user: no access to another owner's row
--   anon: no table access
-- No parallel collection table or production change is introduced here.

-- Drop the old payload/version checks before atomically upgrading existing v1 rows.
alter table public.my_stuff_sync_state
  drop constraint if exists my_stuff_sync_state_payload_check;
alter table public.my_stuff_sync_state
  drop constraint if exists my_stuff_sync_state_schema_version_check;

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
  identity_key text;
  quantity_text text;
  seen_names text[] := array[]::text[];
  seen_ids text[] := array[]::text[];
  seen_collection text[] := array[]::text[];
  seen_value text;
begin
  if p_payload is null or pg_catalog.jsonb_typeof(p_payload) is distinct from 'object' then
    return false;
  end if;
  if not (p_payload ?& array['commanderNames', 'builds', 'collection'])
     or (p_payload - array['commanderNames', 'builds', 'collection']) <> '{}'::jsonb
     or pg_catalog.octet_length(p_payload::text) > 5000000
     or pg_catalog.jsonb_typeof(p_payload -> 'commanderNames') is distinct from 'array'
     or pg_catalog.jsonb_typeof(p_payload -> 'builds') is distinct from 'array'
     or pg_catalog.jsonb_typeof(p_payload -> 'collection') is distinct from 'array'
     or pg_catalog.jsonb_array_length(p_payload -> 'commanderNames') > 200
     or pg_catalog.jsonb_array_length(p_payload -> 'builds') > 200
     or pg_catalog.jsonb_array_length(p_payload -> 'collection') > 50000 then
    return false;
  end if;

  for item in select value from pg_catalog.jsonb_array_elements(p_payload -> 'commanderNames') as values(value)
  loop
    if pg_catalog.jsonb_typeof(item) is distinct from 'string' then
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
    if pg_catalog.jsonb_typeof(build_row) is distinct from 'object'
       or not (build_row ?& array['id', 'title', 'commander', 'status', 'cards'])
       or (build_row - array['id', 'title', 'commander', 'status', 'cards']) <> '{}'::jsonb then
      return false;
    end if;
    if pg_catalog.jsonb_typeof(build_row -> 'id') is distinct from 'string'
       or pg_catalog.btrim(build_row ->> 'id') = '' or pg_catalog.length(build_row ->> 'id') > 120
       or pg_catalog.jsonb_typeof(build_row -> 'title') is distinct from 'string'
       or pg_catalog.btrim(build_row ->> 'title') = '' or pg_catalog.length(build_row ->> 'title') > 300
       or pg_catalog.jsonb_typeof(build_row -> 'commander') is distinct from 'string'
       or pg_catalog.btrim(build_row ->> 'commander') = '' or pg_catalog.length(build_row ->> 'commander') > 300
       or pg_catalog.jsonb_typeof(build_row -> 'status') is distinct from 'string'
       or coalesce(build_row ->> 'status', '') not in ('complete', 'in_brewery') then
      return false;
    end if;
    candidate := build_row ->> 'id';
    if candidate = any(seen_ids) then
      return false;
    end if;
    seen_ids := pg_catalog.array_append(seen_ids, candidate);
    if pg_catalog.jsonb_typeof(build_row -> 'cards') is distinct from 'array'
       or pg_catalog.jsonb_array_length(build_row -> 'cards') > 1000 then
      return false;
    end if;
    for card_row in select value from pg_catalog.jsonb_array_elements(build_row -> 'cards') as values(value)
    loop
      if pg_catalog.jsonb_typeof(card_row) is distinct from 'object'
         or not (card_row ?& array['zone', 'name', 'quantity'])
         or (card_row - array['zone', 'name', 'quantity']) <> '{}'::jsonb
         or pg_catalog.jsonb_typeof(card_row -> 'zone') is distinct from 'string'
         or coalesce(card_row ->> 'zone', '') not in ('main', 'sideboard', 'commander', 'maybeboard')
         or pg_catalog.jsonb_typeof(card_row -> 'name') is distinct from 'string'
         or pg_catalog.btrim(card_row ->> 'name') = '' or pg_catalog.length(card_row ->> 'name') > 300
         or pg_catalog.jsonb_typeof(card_row -> 'quantity') is distinct from 'number' then
        return false;
      end if;
      quantity_text := card_row ->> 'quantity';
      if quantity_text !~ '^[1-9][0-9]{0,5}$' or quantity_text::integer > 100000 then
        return false;
      end if;
    end loop;
  end loop;

  for card_row in select value from pg_catalog.jsonb_array_elements(p_payload -> 'collection') as values(value)
  loop
    if pg_catalog.jsonb_typeof(card_row) is distinct from 'object'
       or not (card_row ?& array['name', 'quantity', 'finish', 'language'])
       or (card_row - array['name', 'quantity', 'finish', 'language', 'scryfallId', 'setCode', 'collectorNumber']) <> '{}'::jsonb
       or pg_catalog.jsonb_typeof(card_row -> 'name') is distinct from 'string'
       or pg_catalog.btrim(card_row ->> 'name') = ''
       or card_row ->> 'name' <> pg_catalog.btrim(card_row ->> 'name')
       or pg_catalog.length(card_row ->> 'name') > 300
       or pg_catalog.jsonb_typeof(card_row -> 'quantity') is distinct from 'number'
       or pg_catalog.jsonb_typeof(card_row -> 'finish') is distinct from 'string'
       or pg_catalog.btrim(card_row ->> 'finish') = ''
       or card_row ->> 'finish' <> pg_catalog.lower(pg_catalog.btrim(card_row ->> 'finish'))
       or pg_catalog.length(card_row ->> 'finish') > 40
       or pg_catalog.jsonb_typeof(card_row -> 'language') is distinct from 'string'
       or pg_catalog.btrim(card_row ->> 'language') = ''
       or card_row ->> 'language' <> pg_catalog.lower(pg_catalog.btrim(card_row ->> 'language'))
       or pg_catalog.length(card_row ->> 'language') > 12 then
      return false;
    end if;
    quantity_text := card_row ->> 'quantity';
    if quantity_text !~ '^[1-9][0-9]{0,5}$' or quantity_text::integer > 100000 then
      return false;
    end if;

    if card_row ? 'scryfallId' and (
      pg_catalog.jsonb_typeof(card_row -> 'scryfallId') is distinct from 'string'
      or card_row ->> 'scryfallId' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ) then
      return false;
    end if;
    if card_row ? 'setCode' and (
      pg_catalog.jsonb_typeof(card_row -> 'setCode') is distinct from 'string'
      or card_row ->> 'setCode' !~ '^[A-Z0-9]{1,20}$'
    ) then
      return false;
    end if;
    if card_row ? 'collectorNumber' and (
      pg_catalog.jsonb_typeof(card_row -> 'collectorNumber') is distinct from 'string'
      or pg_catalog.btrim(card_row ->> 'collectorNumber') = ''
      or card_row ->> 'collectorNumber' <> pg_catalog.btrim(card_row ->> 'collectorNumber')
      or pg_catalog.length(card_row ->> 'collectorNumber') > 40
    ) then
      return false;
    end if;

    if card_row ? 'scryfallId' then
      identity_key := 'scryfall:' || (card_row ->> 'scryfallId');
    else
      identity_key := 'printing:' || pg_catalog.lower(card_row ->> 'name') || '::'
        || coalesce(card_row ->> 'setCode', '') || '::' || coalesce(card_row ->> 'collectorNumber', '');
    end if;
    identity_key := identity_key || '::' || (card_row ->> 'finish') || '::' || (card_row ->> 'language');
    if identity_key = any(seen_collection) then
      return false;
    end if;
    seen_collection := pg_catalog.array_append(seen_collection, identity_key);
  end loop;

  return true;
exception
  when others then
    return false;
end;
$$;

-- Upgrade any existing PR #50 row without deleting or rewriting its private build data.
update public.my_stuff_sync_state
set payload = payload || '{"collection": []}'::jsonb,
    schema_version = 2;

alter table public.my_stuff_sync_state
  add constraint my_stuff_sync_state_schema_version_check check (schema_version = 2),
  add constraint my_stuff_sync_state_payload_check check (public.is_valid_my_stuff_payload(payload));

-- Preserve SELECT/INSERT/UPDATE behavior and add the approved owner-scoped DELETE operation.
revoke all on table public.my_stuff_sync_state from public, anon, authenticated;
grant select (owner_id, schema_version, payload, revision, updated_at)
  on table public.my_stuff_sync_state to authenticated;
grant insert (owner_id, schema_version, payload)
  on table public.my_stuff_sync_state to authenticated;
grant update (schema_version, payload)
  on table public.my_stuff_sync_state to authenticated;
grant delete on table public.my_stuff_sync_state to authenticated;

revoke all on function public.is_valid_my_stuff_payload(jsonb) from public, anon, authenticated;
grant execute on function public.is_valid_my_stuff_payload(jsonb) to authenticated;

-- The existing owner-only policies remain explicit. Add the matching DELETE policy.
drop policy if exists my_stuff_sync_delete_own on public.my_stuff_sync_state;
create policy my_stuff_sync_delete_own
  on public.my_stuff_sync_state for delete to authenticated
  using (owner_id = (select auth.uid()));
