CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT,
  message TEXT NOT NULL,
  order_ref TEXT
);
CREATE INDEX IF NOT EXISTS idx_contact_created ON shipsite_contact_messages(created_at);
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipsite_accounts (
  account_id TEXT PRIMARY KEY,
  google_sub TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL
);
