begin;

select plan(27);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    'a1000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'my-stuff-user-a@local.test',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    'b2000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'my-stuff-user-b@local.test',
    '',
    '{}'::jsonb,
    '{}'::jsonb,
    pg_catalog.now(),
    pg_catalog.now()
  )
on conflict (id) do nothing;

select ok(
  (select relrowsecurity from pg_catalog.pg_class where oid = 'public.my_stuff_sync_state'::regclass),
  'row-level security is enabled'
);
select ok(
  (select relforcerowsecurity from pg_catalog.pg_class where oid = 'public.my_stuff_sync_state'::regclass),
  'row-level security is forced'
);
select ok(not has_table_privilege('anon', 'public.my_stuff_sync_state', 'SELECT'), 'anonymous has no SELECT grant');
select ok(not has_table_privilege('anon', 'public.my_stuff_sync_state', 'INSERT'), 'anonymous has no INSERT grant');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'schema_version', 'SELECT'), 'authenticated can read schema version');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'payload', 'SELECT'), 'authenticated can read the payload');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'revision', 'SELECT'), 'authenticated can read the revision');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'updated_at', 'SELECT'), 'authenticated can read the update timestamp');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'owner_id', 'SELECT'), 'authenticated can filter rows by owner while RLS scopes visible rows');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'owner_id', 'INSERT'), 'authenticated can provide an owner ID for policy checking');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'schema_version', 'INSERT'), 'authenticated can insert the schema version');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'payload', 'INSERT'), 'authenticated can insert the validated payload');
select ok(has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'payload', 'UPDATE'), 'authenticated can update only the payload');
select ok(not has_column_privilege('authenticated', 'public.my_stuff_sync_state', 'owner_id', 'UPDATE'), 'authenticated cannot transfer row ownership');
select ok(not has_table_privilege('authenticated', 'public.my_stuff_sync_state', 'DELETE'), 'authenticated cannot delete the account row');

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', 'a1000000-0000-4000-8000-000000000001', true);
select lives_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('a1000000-0000-4000-8000-000000000001', 1, '{"commanderNames":["A Commander"],"builds":[]}'::jsonb)$$,
  'User A can insert a valid row for User A'
);
select is(
  (select count(*) from public.my_stuff_sync_state),
  1::bigint,
  'User A can read their own row'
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
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('b2000000-0000-4000-8000-000000000002', 1, '{"commanderNames":["B Commander"],"builds":[]}'::jsonb)$$,
  'User B can insert a valid row for User B'
);
select lives_ok(
  $$update public.my_stuff_sync_state
    set payload = '{"commanderNames":["Attempted change"],"builds":[]}'::jsonb
    where owner_id = 'a1000000-0000-4000-8000-000000000001'$$,
  'User B update against User A row is filtered by RLS'
);
select is(
  (select revision from public.my_stuff_sync_state where owner_id = 'a1000000-0000-4000-8000-000000000001'),
  null::bigint,
  'User B cannot observe User A revision after the attempted update'
);
select lives_ok(
  $$update public.my_stuff_sync_state
    set payload = '{"commanderNames":["B Commander"],"builds":[]}'::jsonb
    where owner_id = 'b2000000-0000-4000-8000-000000000002'$$,
  'User B can update their own row'
);
select is(
  (select revision from public.my_stuff_sync_state where owner_id = 'b2000000-0000-4000-8000-000000000002'),
  2::bigint,
  'User B own-payload update increments the revision'
);
select throws_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('a1000000-0000-4000-8000-000000000001', 1, '{"commanderNames":[],"builds":[]}'::jsonb)$$,
  '42501',
  'new row violates row-level security policy for table "my_stuff_sync_state"',
  'User B cannot insert a row owned by User A'
);

reset role;
set local role anon;
select pg_catalog.set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select payload from public.my_stuff_sync_state$$,
  '42501',
  'permission denied for table my_stuff_sync_state',
  'anonymous cannot read My Stuff sync rows'
);
select throws_ok(
  $$insert into public.my_stuff_sync_state (owner_id, schema_version, payload)
    values ('b2000000-0000-4000-8000-000000000002', 1, '{"commanderNames":[],"builds":[]}'::jsonb)$$,
  '42501',
  'permission denied for table my_stuff_sync_state',
  'anonymous cannot insert My Stuff sync rows'
);

reset role;
select ok(
  not public.is_valid_my_stuff_payload('{"commanderNames":[],"builds":[],"notes":["private"]}'::jsonb),
  'payload validator rejects extra fields outside the sync DTO'
);

select * from finish();
rollback;
