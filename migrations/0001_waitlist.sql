CREATE TABLE IF NOT EXISTS waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  variante TEXT NOT NULL CHECK (variante IN ('A', 'B')),
  fonte TEXT,
  consenso_il TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  creato_il TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_waitlist_creato_il ON waitlist(creato_il);
CREATE INDEX IF NOT EXISTS idx_waitlist_variante ON waitlist(variante);

CREATE TABLE IF NOT EXISTS waitlist_rate_limits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_waitlist_rate_limits_ip_created
ON waitlist_rate_limits(ip_hash, created_at);