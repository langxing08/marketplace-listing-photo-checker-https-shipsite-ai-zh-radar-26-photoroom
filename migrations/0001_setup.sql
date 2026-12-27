-- Marketplace Listing Photo Checker: the site's own tables.
-- Contact messages (POST /api/_site/contact) and the analytics kit's events
-- (POST /api/_site/events), per the backend contract in owner-accounts.md.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS shipsite_contact_created_idx ON shipsite_contact_messages (created_at);

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT,
  path TEXT,
  props TEXT,
  occurred_at TEXT,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS shipsite_events_occurred_at_idx ON shipsite_events (occurred_at);
