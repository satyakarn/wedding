-- Run once on a database made before adults, kids and meals. Keeps every invite and reply; earlier headcounts become adults.
ALTER TABLE invites DROP COLUMN max_guests;
ALTER TABLE replies RENAME TO replies_old;
CREATE TABLE replies (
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
INSERT INTO replies (code, name, phone, coming, adults, note, updated_at)
  SELECT code, name, phone, coming, guests, note, updated_at FROM replies_old;
DROP TABLE replies_old;
