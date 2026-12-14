-- Pod-first MTG Inventory & Trading Schema (Kris, Clancey, Robert & future pod members)
create extension if not exists pgcrypto;

create table if not exists public.pods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default encode(gen_random_bytes(4), 'hex'),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.pod_members (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  display_name text not null,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  unique (pod_id, display_name)
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods(id) on delete cascade,
  member_id uuid not null references public.pod_members(id) on delete cascade,
  card_name text not null,
  set_code text not null default '',
  collector_number text not null default '',
  foil text not null default 'normal',
  condition text not null default 'near_mint',
  total_qty integer not null default 0 check (total_qty >= 0),
  locked_qty integer not null default 0 check (locked_qty >= 0),
  trade_qty integer generated always as (greatest(total_qty - locked_qty, 0)) stored,
  price_usd numeric(10, 2) not null default 0,
  source_format text not null default 'manabox',
  updated_at timestamptz not null default now(),
  unique (member_id, card_name, set_code, foil, collector_number)
);

create index if not exists idx_inventory_pod_card
  on public.inventory_items (pod_id, lower(card_name));

create table if not exists public.set_rules (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods(id) on delete cascade,
  member_id uuid not null references public.pod_members(id) on delete cascade,
  set_code text not null,
  rule text not null check (rule in ('OPEN', 'ASK_FIRST', 'DO_NOT_SUGGEST')),
  note text not null default '',
  updated_at timestamptz not null default now(),
  unique (member_id, set_code)
);

create table if not exists public.trade_ledger (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods(id) on delete cascade,
  from_member_id uuid not null references public.pod_members(id) on delete cascade,
  to_member_id uuid not null references public.pod_members(id) on delete cascade,
  card_name text not null,
  set_code text not null default '',
  quantity integer not null default 1 check (quantity > 0),
  price_usd numeric(10, 2) not null default 0,
  status text not null default 'PROPOSED' check (status in ('PROPOSED', 'COMPLETED', 'DECLINED')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.pods enable row level security;
alter table public.pod_members enable row level security;
alter table public.inventory_items enable row level security;
alter table public.set_rules enable row level security;
alter table public.trade_ledger enable row level security;

create policy "pod_members_read_pod" on public.pods
  for select using (exists (select 1 from public.pod_members pm where pm.pod_id = pods.id and pm.user_id = auth.uid()));
create policy "pod_members_read_members" on public.pod_members
  for select using (exists (select 1 from public.pod_members pm where pm.pod_id = pod_members.pod_id and pm.user_id = auth.uid()));
create policy "pod_members_read_inventory" on public.inventory_items
  for select using (exists (select 1 from public.pod_members pm where pm.pod_id = inventory_items.pod_id and pm.user_id = auth.uid()));
create policy "owner_write_own_inventory" on public.inventory_items
  for all using (exists (select 1 from public.pod_members pm where pm.id = inventory_items.member_id and pm.user_id = auth.uid()));
create policy "pod_members_read_set_rules" on public.set_rules
  for select using (exists (select 1 from public.pod_members pm where pm.pod_id = set_rules.pod_id and pm.user_id = auth.uid()));
create policy "owner_write_own_set_rules" on public.set_rules
  for all using (exists (select 1 from public.pod_members pm where pm.id = set_rules.member_id and pm.user_id = auth.uid()));
create policy "pod_members_rw_trades" on public.trade_ledger
  for all using (exists (select 1 from public.pod_members pm where pm.pod_id = trade_ledger.pod_id and pm.user_id = auth.uid()));
