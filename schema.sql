-- One invite per family or guest; its code is the personal link.
CREATE TABLE IF NOT EXISTS invites (
  code       TEXT PRIMARY KEY,
  label      TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- At most one reply per invite: replying again updates it.
-- nonveg, vegan and jain count people; everyone else in the group eats vegetarian.
CREATE TABLE IF NOT EXISTS replies (
  code       TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  coming     INTEGER NOT NULL CHECK (coming IN (0, 1)),
  adults     INTEGER NOT NULL DEFAULT 0 CHECK (adults >= 0),
  kids       INTEGER NOT NULL DEFAULT 0 CHECK (kids >= 0),
  nonveg     INTEGER NOT NULL DEFAULT 0 CHECK (nonveg >= 0),
  vegan      INTEGER NOT NULL DEFAULT 0 CHECK (vegan >= 0),
  jain       INTEGER NOT NULL DEFAULT 0 CHECK (jain >= 0),
  diet       TEXT NOT NULL DEFAULT '',
  note       TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
