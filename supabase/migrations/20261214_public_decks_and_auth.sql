-- Public Deck Submissions (after private storage), Votes, Comments, Pod Wishlists & Loans

create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  pod_id uuid references public.pods(id) on delete set null,
  slug text not null unique,
  title text not null,
  commander text not null default '',
  format text not null default 'commander',
  power_bracket integer not null default 2 check (power_bracket between 1 and 5),
  visibility text not null default 'private' check (visibility in ('private', 'pod', 'public')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  deck_json jsonb not null default '[]'::jsonb,
  makes_it_hum jsonb not null default '[]'::jsonb,
  primer_md text not null default '',
  tags text[] not null default '{}',
  forked_from_id uuid references public.decks(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_decks_public_status on public.decks (visibility, status, updated_at desc);

create table if not exists public.deck_votes (
  deck_id uuid not null references public.decks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (deck_id, user_id)
);

create table if not exists public.deck_comments (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pod_wishlists (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods(id) on delete cascade,
  member_id uuid not null references public.pod_members(id) on delete cascade,
  card_name text not null,
  max_price_usd numeric(10, 2),
  created_at timestamptz not null default now()
);

create table if not exists public.pod_loans (
  id uuid primary key default gen_random_uuid(),
  pod_id uuid not null references public.pods(id) on delete cascade,
  from_member_id uuid not null references public.pod_members(id) on delete cascade,
  to_member_id uuid not null references public.pod_members(id) on delete cascade,
  card_name text not null,
  quantity integer not null default 1 check (quantity > 0),
  due_note text not null default '',
  returned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.decks enable row level security;
alter table public.deck_votes enable row level security;
alter table public.deck_comments enable row level security;
alter table public.pod_wishlists enable row level security;
alter table public.pod_loans enable row level security;

create policy "decks_read_policy" on public.decks
  for select using (
    (visibility = 'public' and status = 'published')
    or owner_id = auth.uid()
    or (visibility = 'pod' and exists (
      select 1 from public.pod_members pm where pm.pod_id = decks.pod_id and pm.user_id = auth.uid()
    ))
  );

create policy "decks_owner_write" on public.decks
  for all using (owner_id = auth.uid());

create policy "deck_votes_read_all" on public.deck_votes for select using (true);
create policy "deck_votes_user_write" on public.deck_votes for all using (user_id = auth.uid());

create policy "deck_comments_read_all" on public.deck_comments for select using (true);
create policy "deck_comments_user_write" on public.deck_comments for all using (user_id = auth.uid());

create policy "pod_wishlists_rw" on public.pod_wishlists
  for all using (exists (select 1 from public.pod_members pm where pm.pod_id = pod_wishlists.pod_id and pm.user_id = auth.uid()));

create policy "pod_loans_rw" on public.pod_loans
  for all using (exists (select 1 from public.pod_members pm where pm.pod_id = pod_loans.pod_id and pm.user_id = auth.uid()));-- Public Deck Submissions (after private storage), Votes, Comments, Pod Wishlists & Loans
