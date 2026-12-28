-- The database itself must make a double booking impossible (booking-rules.md section 8).
--
-- A check in JavaScript ("is anyone holding this slot?") followed by an insert can lose a race:
-- two requests, or two servers sharing this file, can both pass the check before either inserts.
--
-- slot_claims has ONE row per slot (slot_id is the primary key), so SQLite itself refuses a second
-- claim on a slot. The holder of the claim is the only hold that may confirm the slot. A new hold
-- may take over the row only when the old claim is not confirmed and has expired; a released hold
-- deletes its claim.
CREATE TABLE slot_claims (
  slot_id     TEXT PRIMARY KEY,
  hold_id     TEXT NOT NULL REFERENCES holds (id),
  expires_at  INTEGER NOT NULL,
  confirmed   INTEGER NOT NULL DEFAULT 0 CHECK (confirmed IN (0, 1))
);

CREATE UNIQUE INDEX slot_claims_by_hold ON slot_claims (hold_id);

-- Claims for holds that already exist (the live database from the soft launch).
-- A confirmed hold wins over an active one; if the soft launch left two bookings on one slot,
-- the first is kept here and the desk sorts out the other (OR IGNORE).
INSERT OR IGNORE INTO slot_claims (slot_id, hold_id, expires_at, confirmed)
  SELECT slot_id, id, expires_at, 1 FROM holds WHERE status = 'confirmed' ORDER BY created_at;
INSERT OR IGNORE INTO slot_claims (slot_id, hold_id, expires_at, confirmed)
  SELECT slot_id, id, expires_at, 0 FROM holds WHERE status = 'active' ORDER BY created_at;
