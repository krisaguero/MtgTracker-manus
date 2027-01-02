begin;

select plan(33);

insert into auth.users (
  id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  ('a1000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'my-stuff-user-a@local.test', '', '{}'::jsonb, '{}'::jsonb, pg_catalog.now(), pg_catalog.now()),
  ('b2000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'my-stuff-user-b@local.test', '', '{}'::jsonb, '{}'::jsonb, pg_catalog.now(), pg_catalog.now())
on conflict (id) do nothing;

select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.my_stuff_sync_state'::regclass),
  'row-level security is enabled'
);
select ok(
  (select relforcerowsecurity from pg_catalog.pg_class where oid = 'public.my_stuff_sync_state'::regclass),
  'row-level security is forced'
);
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'payload', 'SELECT'), 'authenticated can select the payload');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'owner_id', 'INSERT'), 'authenticated can provide owner ID for RLS checking');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'payload', 'UPDATE'), 'authenticated can update the payload');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'schema_version', 'UPDATE'), 'authenticated can update the payload schema version');
select ok(has_table_privilege('authenticated', 'public.my_stuff_sync_state', 'DELETE'), 'authenticated has DELETE privilege subject to owner RLS');
select ok(not has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'owner_id', 'UPDATE'), 'authenticated cannot transfer row ownership');
select ok(not has_table_privilege('anon', 'public.my_stuff_sync_state', 'SELECT'), 'anon has no SELECT grant');
select ok(not has_table_privilege('anon', 'public.my_stuff_sync_state', 'INSERT'), 'anon has no INSERT grant');
select ok(not has_table_privilege('anon', 'public.my_stuff_sync_state', 'UPDATE'), 'anon has no UPDATE grant');
select ok(not has_table_privilege('anon', 'public.my_stuff_sync_state', 'DELETE'), 'anon has no DELETE grant');

select ok(
  public.is_valid_my_stuff_payload(
    '{"commanderNames":[],"builds":[],"collection":[{"name":"Sol Ring","quantity":2,"scryfallId":"a1234567-1234-4234-8234-1234567890ab","setCode":"CMM","collectorNumber":"389","finish":"foil","language":"ja"}]}'::jsonb
  ),
  'valid collection identity preserves finish and language separately'
);
select ok(
  not public.is_valid_my_stuff_payload(
    '{"commanderNames":[],"builds":[],"collection":[{"name":"Sol Ring","quantity":2,"finish":"foil","language":"en","price":4.25}]}'::jsonb
  ),
  'payload rejects private price fields outside the allow-list'
);
select ok(
  not public.is_valid_my_stuff_payload(
    '{"commanderNames":[],"builds":[],"collection":[{"name":"Sol Ring","quantity":2,"finish":"foil","language":"en","scanPath":"private/scan.png","rawCsv":"private.csv"}]}'::jsonb
  ),
  'payload rejects scan and raw CSV fields outside the allow-list'
);
select ok(
  not public.is_valid_my_stuff_payload(
    '{"commanderNames":[],"builds":[],"collection":[{"name":"Sol Ring","quantity":2,"finish":"foil","language":"en","condition":"Near Mint"}]}'::jsonb
  ),
  'payload rejects acquisition or condition details outside the allow-list'
);

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('a1000000-0000-4000-8000-000000000001', 2, '{"commanderNames":["A Commander"],"builds":[],"collection":[{"name":"Sol Ring","quantity":2,"finish":"foil","language":"ja"}]}'::jsonb)$$,
  'User A can insert their own row'
);
select is(
  (select count(*) from public.my_stuff_sync_state),
  1::bigint,
  'User A can read their own row'
);
select lives_ok(
  $$update public.my_stuff_sync_state
    set payload = '{"commanderNames":["A Commander"],"builds":[],"collection":[{"name":"Sol Ring","quantity":3,"finish":"foil","language":"ja"}]}'::jsonb,
        schema_version = 2
    where owner_id = 'a1000000-0000-4000-8000-000000000001'$$,
  'User A can update their own row'
);
select is(
  (select revision from public.my_stuff_sync_state where owner_id = 'a1000000-0000-4000-8000-000000000001'),
  2::bigint,
  'User A own-payload update increments the revision'
);

reset role;
set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', 'b2000000-0000-4000-8000-000000000002', true);
select is(
  (select count(*) from public.my_stuff_sync_state),
  0::bigint,
  'User B cannot read User A row'
);
select lives_ok(
  $$update public.my_stuff_sync_state
    set payload = '{"commanderNames":["Attempted change"],"builds":[],"collection":[]}'::jsonb
    where owner_id = 'a1000000-0000-4000-8000-000000000001'$$,
  'User B update against User A row is filtered by RLS'
);
select is(
  (select revision from public.my_stuff_sync_state where owner_id = 'a1000000-0000-4000-8000-000000000001'),
  null::bigint,
  'User B cannot observe User A revision after attempted update'
);
with deleted as (
  delete from public.my_stuff_sync_state
  where owner_id = 'a1000000-0000-4000-8000-000000000001'
  returning owner_id
)
select is((select count(*) from deleted), 0::bigint, 'User B cannot delete User A row');
select lives_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('b2000000-0000-4000-8000-000000000002', 2, '{"commanderNames":["B Commander"],"builds":[],"collection":[]}'::jsonb)$$,
  'User B can insert their own row'
);
select is(
  (select count(*) from public.my_stuff_sync_state),
  1::bigint,
  'User B can read their own row'
);
select throws_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('a1000000-0000-4000-8000-000000000001', 2, '{"commanderNames":[],"builds":[],"collection":[]}'::jsonb)$$,
  '42501', null,
  'User B cannot insert a row owned by User A'
);

reset role;
set local role anon;
select pg_catalog.set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select payload from public.my_stuff_sync_state$$,
  '42501', null,
  'anon cannot read My Stuff account rows'
);
select throws_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('b2000000-0000-4000-8000-000000000002', 2, '{"commanderNames":[],"builds":[],"collection":[]}'::jsonb)$$,
  '42501', null,
  'anon cannot insert My Stuff account rows'
);
select throws_ok(
  $$update public.my_stuff_sync_state set payload = '{"commanderNames":[],"builds":[],"collection":[]}'::jsonb$$,
  '42501', null,
  'anon cannot update My Stuff account rows'
);
select throws_ok(
  $$delete from public.my_stuff_sync_state$$,
  '42501', null,
  'anon cannot delete My Stuff account rows'
);

reset role;
set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
with deleted as (
  delete from public.my_stuff_sync_state
  where owner_id = 'a1000000-0000-4000-8000-000000000001'
  returning owner_id
)
select is((select count(*) from deleted), 1::bigint, 'User A can delete their own row');
select is(
  (select count(*) from public.my_stuff_sync_state),
  0::bigint,
  'User A no longer reads the deleted own row'
);

select * from finish();
rollback;
