begin;

-- Stable, security-definer checks avoid recursive policies on pod_members.
create or replace function public.is_pod_member(p_pod_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.pod_members pm
    where pm.pod_id = p_pod_id and pm.user_id = auth.uid()
  );
$$;

create or replace function public.is_pod_member_owner(p_pod_id uuid, p_member_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.pod_members pm
    where pm.id = p_member_id and pm.pod_id = p_pod_id and pm.user_id = auth.uid()
  );
$$;

revoke all on function public.is_pod_member(uuid) from public, anon;
revoke all on function public.is_pod_member_owner(uuid, uuid) from public, anon;
grant execute on function public.is_pod_member(uuid) to authenticated;
grant execute on function public.is_pod_member_owner(uuid, uuid) to authenticated;

-- Replace self-referencing membership checks with the bounded helper.
drop policy if exists "pod_members_read_pod" on public.pods;
create policy "pod_members_read_pod" on public.pods
  for select to authenticated using (public.is_pod_member(id));
drop policy if exists "pod_members_read_members" on public.pod_members;
create policy "pod_members_read_members" on public.pod_members
  for select to authenticated using (public.is_pod_member(pod_id));

-- Never expose normalized full holdings to other pod members.
drop policy if exists "pod_members_read_inventory" on public.inventory_items;
drop policy if exists "owner_write_own_inventory" on public.inventory_items;
drop policy if exists "owners manage only their own pod inventory" on public.inventory_items;
create policy "owners manage only their own pod inventory" on public.inventory_items
  for all to authenticated
  using (public.is_pod_member_owner(pod_id, member_id))
  with check (public.is_pod_member_owner(pod_id, member_id));
drop policy if exists "pod_members_read_set_rules" on public.set_rules;
drop policy if exists "owner_write_own_set_rules" on public.set_rules;
drop policy if exists "members read pod set rules" on public.set_rules;
drop policy if exists "owners manage their own set rules" on public.set_rules;
create policy "members read pod set rules" on public.set_rules
  for select to authenticated using (public.is_pod_member(pod_id));
create policy "owners manage their own set rules" on public.set_rules
  for all to authenticated
  using (public.is_pod_member_owner(pod_id, member_id))
  with check (public.is_pod_member_owner(pod_id, member_id));

create table if not exists public.pod_member_preferences (
  pod_id uuid not null references public.pods(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  share_duplicate_counts boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (pod_id, user_id)
);
-- Keep default-on sharing limited to the intended first three users. Populate
-- this private UUID allowlist only after their Supabase Auth identities are verified.
create table if not exists public.pod_duplicate_share_default_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.pod_duplicate_share_default_users enable row level security;
revoke all on table public.pod_duplicate_share_default_users from anon, public, authenticated;
create unique index if not exists pod_members_one_auth_user_per_pod_idx
  on public.pod_members (pod_id, user_id) where user_id is not null;

create table if not exists public.pod_duplicate_shares (
  pod_id uuid not null references public.pods(id) on delete cascade,
  member_id uuid not null references public.pod_members(id) on delete cascade,
  member_name text not null,
  name_key text not null,
  card_name text not null,
  copies integer not null check (copies > 1),
  updated_at timestamptz not null default now(),
  primary key (pod_id, member_id, name_key)
);
create index if not exists pod_duplicate_shares_pod_card_idx
  on public.pod_duplicate_shares (pod_id, lower(card_name));

alter table public.pod_member_preferences enable row level security;
alter table public.pod_member_preferences force row level security;
alter table public.pod_duplicate_shares enable row level security;
alter table public.pod_duplicate_shares force row level security;
revoke all on table public.pod_member_preferences from anon, public, authenticated;
revoke all on table public.pod_duplicate_shares from anon, public, authenticated;
grant select on table public.pod_member_preferences to authenticated;
grant select on table public.pod_duplicate_shares to authenticated;

drop policy if exists "members read their own pod preferences" on public.pod_member_preferences;
create policy "members read their own pod preferences" on public.pod_member_preferences
  for select to authenticated
  using (user_id = auth.uid() and public.is_pod_member(pod_id));
drop policy if exists "members update their own pod preferences" on public.pod_member_preferences;
drop policy if exists "pod members read duplicate summaries only" on public.pod_duplicate_shares;
create policy "pod members read duplicate summaries only" on public.pod_duplicate_shares
  for select to authenticated
  using (public.is_pod_member(pod_id));

create or replace function public.seed_pod_duplicate_preferences()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_share_by_default boolean := false;
begin
  if new.user_id is not null then
    select exists (
      select 1 from public.pod_duplicate_share_default_users defaults
      where defaults.user_id = new.user_id
    ) into v_share_by_default;
    insert into public.pod_member_preferences (pod_id, user_id, share_duplicate_counts)
    values (new.pod_id, new.user_id, v_share_by_default)
    on conflict (pod_id, user_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.seed_pod_duplicate_preferences() from public, anon, authenticated;
drop trigger if exists seed_pod_duplicate_preferences on public.pod_members;
create trigger seed_pod_duplicate_preferences
  after insert or update of pod_id, user_id on public.pod_members
  for each row execute function public.seed_pod_duplicate_preferences();

create or replace function public.seed_existing_pod_duplicate_preferences_for_default_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.pod_member_preferences (pod_id, user_id, share_duplicate_counts)
  select pm.pod_id, new.user_id, true
  from public.pod_members pm
  where pm.user_id = new.user_id
  on conflict (pod_id, user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.seed_existing_pod_duplicate_preferences_for_default_user() from public, anon, authenticated;
drop trigger if exists seed_existing_pod_duplicate_preferences_for_default_user on public.pod_duplicate_share_default_users;
create trigger seed_existing_pod_duplicate_preferences_for_default_user
  after insert on public.pod_duplicate_share_default_users
  for each row execute function public.seed_existing_pod_duplicate_preferences_for_default_user();

create or replace function public.cleanup_pod_member_shares()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if tg_op = 'DELETE' then
    if old.user_id is not null and not exists (
      select 1 from public.pod_members pm
      where pm.pod_id = old.pod_id and pm.user_id = old.user_id and pm.id <> old.id
    ) then
      delete from public.pod_member_preferences
      where pod_id = old.pod_id and user_id = old.user_id;
    end if;
    return old;
  end if;
  if old.user_id is distinct from new.user_id or old.pod_id is distinct from new.pod_id then
    delete from public.pod_duplicate_shares where member_id = old.id;
    if old.user_id is not null and not exists (
      select 1 from public.pod_members pm
      where pm.pod_id = old.pod_id and pm.user_id = old.user_id and pm.id <> old.id
    ) then
      delete from public.pod_member_preferences
      where pod_id = old.pod_id and user_id = old.user_id;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.cleanup_pod_member_shares() from public, anon, authenticated;
drop trigger if exists cleanup_pod_member_shares on public.pod_members;
create trigger cleanup_pod_member_shares
  after delete or update on public.pod_members
  for each row execute function public.cleanup_pod_member_shares();

insert into public.pod_member_preferences (pod_id, user_id, share_duplicate_counts)
select pm.pod_id, pm.user_id, true
from public.pod_members pm
join public.pod_duplicate_share_default_users defaults on defaults.user_id = pm.user_id
on conflict (pod_id, user_id) do nothing;

create or replace function public.get_my_pod_sharing_settings()
returns table (
  pod_id uuid,
  pod_name text,
  member_id uuid,
  display_name text,
  share_duplicate_counts boolean
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select pm.pod_id, p.name, pm.id, pm.display_name,
         coalesce(pref.share_duplicate_counts, false)
  from public.pod_members pm
  join public.pods p on p.id = pm.pod_id
  left join public.pod_member_preferences pref
    on pref.pod_id = pm.pod_id and pref.user_id = pm.user_id
  where pm.user_id = auth.uid()
  order by p.name;
$$;
revoke all on function public.get_my_pod_sharing_settings() from public, anon;
grant execute on function public.get_my_pod_sharing_settings() to authenticated;

create or replace function public.refresh_my_pod_duplicate_shares(p_pod_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_member_id uuid;
  v_member_name text;
  v_sharing boolean;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select pm.id, pm.display_name into v_member_id, v_member_name
  from public.pod_members pm
  where pm.pod_id = p_pod_id and pm.user_id = v_user_id;
  if not found then
    raise exception 'Pod membership is not available for this account';
  end if;

  select coalesce(pref.share_duplicate_counts, false) into v_sharing
  from public.pod_member_preferences pref
  where pref.pod_id = p_pod_id and pref.user_id = v_user_id;
  v_sharing := coalesce(v_sharing, false);

  delete from public.pod_duplicate_shares
  where pod_id = p_pod_id and member_id = v_member_id;
  if not v_sharing then
    return;
  end if;

  insert into public.pod_duplicate_shares
    (pod_id, member_id, member_name, name_key, card_name, copies, updated_at)
  select p_pod_id, v_member_id, v_member_name,
         lower(btrim(cards.name)), min(btrim(cards.name)), sum(cards.quantity)::integer, now()
  from public.mtg_inventory_cards cards
  join public.mtg_inventory_snapshots snapshots
    on snapshots.id = cards.snapshot_id and snapshots.owner_id = cards.owner_id
  where cards.owner_id = v_user_id and snapshots.status = 'active'
  group by lower(btrim(cards.name))
  having sum(cards.quantity) > 1;
end;
$$;
revoke all on function public.refresh_my_pod_duplicate_shares(uuid) from public, anon;
grant execute on function public.refresh_my_pod_duplicate_shares(uuid) to authenticated;

create or replace function public.set_my_pod_duplicate_preference(p_pod_id uuid, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_user_id uuid := auth.uid();
  v_member_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  select pm.id into v_member_id from public.pod_members pm
  where pm.pod_id = p_pod_id and pm.user_id = v_user_id;
  if not found then raise exception 'Pod membership is not available for this account'; end if;

  insert into public.pod_member_preferences (pod_id, user_id, share_duplicate_counts, updated_at)
  values (p_pod_id, v_user_id, p_enabled, now())
  on conflict (pod_id, user_id) do update
  set share_duplicate_counts = excluded.share_duplicate_counts, updated_at = now();

  if p_enabled then
    perform public.refresh_my_pod_duplicate_shares(p_pod_id);
  else
    delete from public.pod_duplicate_shares
    where pod_id = p_pod_id and member_id = v_member_id;
  end if;
end;
$$;
revoke all on function public.set_my_pod_duplicate_preference(uuid, boolean) from public, anon;
grant execute on function public.set_my_pod_duplicate_preference(uuid, boolean) to authenticated;

-- Trade proposals are visible only to their two parties. Changes occur through approval RPCs.
alter table public.trade_ledger add column if not exists from_approved_at timestamptz;
alter table public.trade_ledger add column if not exists to_approved_at timestamptz;
alter table public.trade_ledger add column if not exists from_completed_at timestamptz;
alter table public.trade_ledger add column if not exists to_completed_at timestamptz;
alter table public.trade_ledger enable row level security;
alter table public.trade_ledger force row level security;
drop policy if exists "pod_members_rw_trades" on public.trade_ledger;
drop policy if exists "trade parties read proposals" on public.trade_ledger;
drop policy if exists "trade owner creates unapproved proposal" on public.trade_ledger;
revoke all on table public.trade_ledger from anon, public, authenticated;
grant select, insert on table public.trade_ledger to authenticated;

create or replace function public.is_pod_trade_party(p_trade_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.trade_ledger t
    join public.pod_members from_member on from_member.id = t.from_member_id
    join public.pod_members to_member on to_member.id = t.to_member_id
    where t.id = p_trade_id
      and from_member.pod_id = t.pod_id and to_member.pod_id = t.pod_id
      and auth.uid() in (from_member.user_id, to_member.user_id)
  );
$$;

create or replace function public.can_create_pod_trade(p_pod_id uuid, p_from_member_id uuid, p_to_member_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select p_from_member_id <> p_to_member_id and exists (
    select 1
    from public.pod_members from_member
    join public.pod_members to_member on to_member.pod_id = from_member.pod_id
    where from_member.id = p_from_member_id
      and from_member.pod_id = p_pod_id
      and from_member.user_id = auth.uid()
      and to_member.id = p_to_member_id
      and to_member.user_id is not null
      and to_member.user_id <> auth.uid()
  );
$$;
revoke all on function public.is_pod_trade_party(uuid) from public, anon;
revoke all on function public.can_create_pod_trade(uuid, uuid, uuid) from public, anon;
grant execute on function public.is_pod_trade_party(uuid) to authenticated;
grant execute on function public.can_create_pod_trade(uuid, uuid, uuid) to authenticated;

create policy "trade parties read proposals" on public.trade_ledger
  for select to authenticated using (public.is_pod_trade_party(id));
create policy "trade owner creates unapproved proposal" on public.trade_ledger
  for insert to authenticated
  with check (
    public.can_create_pod_trade(pod_id, from_member_id, to_member_id)
    and status = 'PROPOSED'
    and from_approved_at is null and to_approved_at is null
    and from_completed_at is null and to_completed_at is null
  );

create or replace function public.approve_pod_trade(p_trade_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_trade public.trade_ledger%rowtype;
  v_from_user uuid;
  v_to_user uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_trade from public.trade_ledger where id = p_trade_id for update;
  if not found or not public.is_pod_trade_party(p_trade_id) then raise exception 'Trade is not available to this account'; end if;
  if v_trade.status <> 'PROPOSED' then raise exception 'Only proposed trades can be approved'; end if;
  select user_id into v_from_user from public.pod_members where id = v_trade.from_member_id and pod_id = v_trade.pod_id;
  select user_id into v_to_user from public.pod_members where id = v_trade.to_member_id and pod_id = v_trade.pod_id;
  if auth.uid() = v_from_user then
    update public.trade_ledger set from_approved_at = coalesce(from_approved_at, now()), updated_at = now() where id = p_trade_id;
  elsif auth.uid() = v_to_user then
    update public.trade_ledger set to_approved_at = coalesce(to_approved_at, now()), updated_at = now() where id = p_trade_id;
  else
    raise exception 'Only a trade party can approve';
  end if;
end;
$$;

create or replace function public.decline_pod_trade(p_trade_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if not public.is_pod_trade_party(p_trade_id) then raise exception 'Trade is not available to this account'; end if;
  update public.trade_ledger set status = 'DECLINED', updated_at = now()
  where id = p_trade_id and status = 'PROPOSED';
  if not found then raise exception 'Only proposed trades can be declined'; end if;
end;
$$;

create or replace function public.complete_pod_trade(p_trade_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_trade public.trade_ledger%rowtype;
  v_from_user uuid;
  v_to_user uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into v_trade from public.trade_ledger where id = p_trade_id for update;
  if not found or not public.is_pod_trade_party(p_trade_id) then raise exception 'Trade is not available to this account'; end if;
  if v_trade.status <> 'PROPOSED' or v_trade.from_approved_at is null or v_trade.to_approved_at is null then
    raise exception 'Both parties must approve before confirming completion';
  end if;
  select user_id into v_from_user from public.pod_members where id = v_trade.from_member_id and pod_id = v_trade.pod_id;
  select user_id into v_to_user from public.pod_members where id = v_trade.to_member_id and pod_id = v_trade.pod_id;
  if auth.uid() = v_from_user then
    update public.trade_ledger
    set from_completed_at = coalesce(from_completed_at, now()),
        status = case when to_completed_at is null then 'PROPOSED' else 'COMPLETED' end,
        updated_at = now()
    where id = p_trade_id;
  elsif auth.uid() = v_to_user then
    update public.trade_ledger
    set to_completed_at = coalesce(to_completed_at, now()),
        status = case when from_completed_at is null then 'PROPOSED' else 'COMPLETED' end,
        updated_at = now()
    where id = p_trade_id;
  else
    raise exception 'Only a trade party can confirm completion';
  end if;
end;
$$;

revoke all on function public.approve_pod_trade(uuid) from public, anon;
revoke all on function public.decline_pod_trade(uuid) from public, anon;
revoke all on function public.complete_pod_trade(uuid) from public, anon;
grant execute on function public.approve_pod_trade(uuid) to authenticated;
grant execute on function public.decline_pod_trade(uuid) to authenticated;
grant execute on function public.complete_pod_trade(uuid) to authenticated;

commit;
