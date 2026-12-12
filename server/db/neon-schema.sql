-- Neon PostgreSQL Schema for MtgTracker-manus
-- Run in Neon SQL Editor when DATABASE_URL is connected.

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  open_id TEXT NOT NULL UNIQUE,
  email TEXT,
  name TEXT,
  login_method TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_signed_in TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_imports (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  file_hash TEXT NOT NULL,
  file_name TEXT NOT NULL,
  row_count INTEGER NOT NULL DEFAULT 0,
  import_mode TEXT NOT NULL DEFAULT 'merge',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS inventory_imports_user_file_hash_idx
  ON inventory_imports (user_id, file_hash);

CREATE TABLE IF NOT EXISTS inventory_cards (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  import_id BIGINT REFERENCES inventory_imports(id) ON DELETE SET NULL,
  card_name TEXT NOT NULL,
  set_code TEXT NOT NULL DEFAULT '',
  finish TEXT NOT NULL DEFAULT 'nonfoil',
  quantity INTEGER NOT NULL DEFAULT 0,
  scryfall_id TEXT,
  condition TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS inventory_cards_user_card_set_finish_idx
  ON inventory_cards (user_id, card_name, set_code, finish);

CREATE TABLE IF NOT EXISTS user_decks (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  deck_slug TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'owned',
  lent_to TEXT,
  notes TEXT,
  proxy_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS user_decks_user_deck_slug_idx
  ON user_decks (user_id, deck_slug);
