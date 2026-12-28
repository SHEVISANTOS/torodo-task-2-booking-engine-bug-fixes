// YOUR tests. Add at least 5 tests here for rules that the provided tests do not cover.
// Give each test a name that says which rule it checks (see docs/booking-rules.md).
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { slotAt, startServer } from './helpers/server.js';

// Thursday 17 December 2026, 10:00 in India.
let app;
beforeEach(async () => { app = await startServer('2026-12-17T10:00:00+05:30'); });
afterEach(async () => { await app.close(); });

const hold = (slotId, phone = '9000012345', name = 'Arjun') => app.post('/api/holds', { slotId, phone, name });

test('example: the health check answers', async () => {
  const res = await app.get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ok: true });
});

test('rule 1: Vijay Nagar has a 23:00 slot on a Friday, but not on a Thursday', async () => {
  const friday = await app.get('/api/slots?pitch=VN-C2&date=2026-12-18');
  assert.equal(friday.body.slots.length, 18);
  assert.equal(friday.body.slots.at(-1).start, '23:00');
  assert.equal(friday.body.slots.at(-1).end, '24:00');
  const thursday = await app.get('/api/slots?pitch=VN-C2&date=2026-12-24');
  assert.equal(thursday.body.slots.at(-1).start, '22:00');
  assert.equal((await hold('VN-C2-2026-12-24-23')).body.error.code, 'NO_SUCH_SLOT');
});

test('rule 2: Christmas Day (a special weekday) adds Rs 200 to the Rau football pitch', async () => {
  const grid = await app.get('/api/slots?pitch=RAU-F1&date=2026-12-25');
  assert.equal(slotAt(grid.body, '10:00').pricePaise, 120000); // off-peak 1,000 + 200
  assert.equal(slotAt(grid.body, '19:00').pricePaise, 180000); // peak 1,600 + 200
});

test('rule 3: a hold placed exactly 60 minutes before the slot starts is allowed', async () => {
  app.setNow('2026-12-17T17:00:00+05:30');
  const res = await hold('VN-C1-2026-12-17-18');
  assert.equal(res.status, 201);
});

test('rule 3: when one of 2 holds expires, the phone may hold a new slot', async () => {
  assert.equal((await hold('VN-C1-2026-12-17-18')).status, 201);
  app.setNow('2026-12-17T10:05:00+05:30');
  assert.equal((await hold('VN-C1-2026-12-17-19')).status, 201);
  // At 10:10 the first hold has expired; the second is still active.
  app.setNow('2026-12-17T10:10:00+05:30');
  assert.equal((await hold('VN-C1-2026-12-17-20')).status, 201);
  // Now 2 are active again, so a fourth is refused.
  assert.equal((await hold('VN-C1-2026-12-17-21')).body.error.code, 'HOLD_LIMIT');
});

test('rule 4: the 12-digit "91..." form is the same person as the 10-digit form', async () => {
  assert.equal((await hold('VN-C1-2026-12-17-18', '919000012345')).status, 201);
  assert.equal((await hold('VN-C1-2026-12-17-19', '91 90000 12345')).status, 201);
  const third = await hold('VN-C1-2026-12-17-20', '9000012345');
  assert.equal(third.body.error.code, 'HOLD_LIMIT');
});

test('rule 6: releasing twice is fine, and a released slot is free for someone else', async () => {
  const h = await hold('VN-C1-2026-12-17-18');
  assert.equal((await app.del(`/api/holds/${h.body.holdId}`)).status, 204);
  assert.equal((await app.del(`/api/holds/${h.body.holdId}`)).status, 204);
  const grid = await app.get('/api/slots?pitch=VN-C1&date=2026-12-17');
  assert.equal(slotAt(grid.body, '18:00').status, 'free');
  assert.equal((await hold('VN-C1-2026-12-17-18', '8000054321', 'Neha')).status, 201);
});

test('rule 8: the database itself refuses a second claim on one slot', async () => {
  const h = await hold('VN-C1-2026-12-17-18');
  // Skip the JavaScript checks and write straight into the database, as a second server might.
  app.db.prepare(
    `INSERT INTO holds (id, slot_id, pitch_id, phone, name, amount_paise, created_at, expires_at)
     VALUES ('sneaky', 'VN-C1-2026-12-17-18', 'VN-C1', '8000054321', 'Neha', 140000, 0, 9e12)`,
  ).run();
  assert.throws(
    () => app.db.prepare(`INSERT INTO slot_claims (slot_id, hold_id, expires_at) VALUES ('VN-C1-2026-12-17-18', 'sneaky', 9e12)`).run(),
    /UNIQUE constraint failed: slot_claims.slot_id/,
  );
  assert.equal(h.status, 201);
});
