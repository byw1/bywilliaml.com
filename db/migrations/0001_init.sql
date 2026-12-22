-- Schema for the booking pages, /admin, /birthday and /date. Cloudflare D1 (SQLite).
--
-- Design notes:
--  * OAuth refresh tokens are the crown jewels here, so they are stored
--    encrypted (AES-256-GCM, see src/lib/crypto.ts). The database never holds
--    a plaintext credential.
--  * SQLite has no timestamp type. Every instant is UTC text in the exact shape
--    of Date.toISOString() ("2026-12-22T07:37:14.000Z"), so string order is time
--    order. Never write datetime('now'): its format sorts differently. Wall-clock
--    times appear only as the "HH:mm" strings inside booking_types.availability,
--    interpreted in booking_types.time_zone.
--  * src/lib/db.ts turns timestamp, boolean, JSON and id columns back into
--    their TypeScript types by column name. Add new ones to its lists.

CREATE TABLE IF NOT EXISTS connections (
  id             TEXT PRIMARY KEY,
  provider       TEXT    NOT NULL CHECK (provider IN ('google', 'zoho')),
  account_email  TEXT    NOT NULL,
  display_name   TEXT,
  access_token   TEXT,
  refresh_token  TEXT    NOT NULL,
  expires_at     TEXT,
  scopes         TEXT,
  -- Zoho returns a per-datacentre API domain at token time (.com, .eu, .in are
  -- genuinely different hosts). Unused for Google.
  api_domain     TEXT,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (provider, account_email)
);

-- Calendars discovered under a connection. `blocks_time` is the switch that
-- makes cross-account conflict checking work: flip it on for every calendar
-- that should make you unbookable, regardless of which link is being booked.
CREATE TABLE IF NOT EXISTS calendars (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  connection_id  TEXT    NOT NULL REFERENCES connections (id) ON DELETE CASCADE,
  remote_id      TEXT    NOT NULL,
  summary        TEXT,
  time_zone      TEXT,
  is_primary     INTEGER NOT NULL DEFAULT 0,
  blocks_time    INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (connection_id, remote_id)
);

-- One row per public booking link. `slug` is the URL: /meet/<slug>.
CREATE TABLE IF NOT EXISTS booking_types (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  slug                    TEXT    NOT NULL UNIQUE,
  title                   TEXT    NOT NULL,
  description             TEXT,
  duration_minutes        INTEGER NOT NULL DEFAULT 30,
  -- Which account creates the event, and therefore which address the calendar
  -- invitation arrives from. This is the whole point of having two links.
  host_connection_id      TEXT    REFERENCES connections (id) ON DELETE SET NULL,
  host_calendar_remote_id TEXT,
  time_zone               TEXT    NOT NULL DEFAULT 'America/Los_Angeles',
  -- JSON: { "1": [["09:00","17:00"]], ... } keyed by ISO weekday, 1 = Monday.
  availability            TEXT    NOT NULL DEFAULT '{}' CHECK (json_valid(availability)),
  buffer_before_minutes   INTEGER NOT NULL DEFAULT 0,
  buffer_after_minutes    INTEGER NOT NULL DEFAULT 10,
  min_notice_minutes      INTEGER NOT NULL DEFAULT 240,
  max_days_ahead          INTEGER NOT NULL DEFAULT 30,
  slot_increment_minutes  INTEGER NOT NULL DEFAULT 30,
  max_per_day             INTEGER,
  is_active               INTEGER NOT NULL DEFAULT 1,
  created_at              TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at              TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id                  TEXT PRIMARY KEY,
  booking_type_id     INTEGER NOT NULL REFERENCES booking_types (id) ON DELETE CASCADE,
  starts_at           TEXT    NOT NULL,
  ends_at             TEXT    NOT NULL,
  invitee_name        TEXT    NOT NULL,
  invitee_email       TEXT    NOT NULL,
  invitee_notes       TEXT,
  invitee_time_zone   TEXT,
  status              TEXT    NOT NULL DEFAULT 'confirmed'
                              CHECK (status IN ('confirmed', 'cancelled')),
  meeting_url         TEXT,
  remote_event_id     TEXT,
  remote_calendar_id  TEXT,
  cancel_token        TEXT    NOT NULL,
  created_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  cancelled_at        TEXT
);

-- What stops a double-book: two invitees racing for the same slot on the same
-- link cannot both land, whatever the calendar API says.
CREATE UNIQUE INDEX IF NOT EXISTS bookings_no_double_book
  ON bookings (booking_type_id, starts_at)
  WHERE status = 'confirmed';

CREATE INDEX IF NOT EXISTS bookings_starts_at_idx ON bookings (starts_at);

-- RSVPs from the birthday page. Privacy: phone and email are never public.
CREATE TABLE IF NOT EXISTS birthday_rsvps (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  email       TEXT    NOT NULL,
  message     TEXT,
  plus_one    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- One RSVP per person. A second submission from the same address updates the
-- first rather than posting a duplicate name.
CREATE UNIQUE INDEX IF NOT EXISTS birthday_rsvps_email_key
  ON birthday_rsvps (lower(email));

CREATE INDEX IF NOT EXISTS birthday_rsvps_created_at_idx
  ON birthday_rsvps (created_at);

-- Answers from the /date page. Each submission is also emailed; this table is
-- the copy that survives a bounced or misconfigured email.
CREATE TABLE IF NOT EXISTS date_requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  phone       TEXT    NOT NULL,
  day         TEXT    NOT NULL,
  time        TEXT    NOT NULL,
  food        TEXT    NOT NULL,
  activity    TEXT    NOT NULL,
  no_clicks   INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS date_requests_created_at_idx
  ON date_requests (created_at);
