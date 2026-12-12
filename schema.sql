-- One invite per family or guest; its code is the personal link.
CREATE TABLE IF NOT EXISTS invites (
  code       TEXT PRIMARY KEY,
  label      TEXT NOT NULL,
  max_guests INTEGER NOT NULL CHECK (max_guests BETWEEN 1 AND 20),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- At most one reply per invite: replying again updates it.
CREATE TABLE IF NOT EXISTS replies (
  code       TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  coming     INTEGER NOT NULL CHECK (coming IN (0, 1)),
  guests     INTEGER NOT NULL CHECK (guests BETWEEN 0 AND 20),
  note       TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
