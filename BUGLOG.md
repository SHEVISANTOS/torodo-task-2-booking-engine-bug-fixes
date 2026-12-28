# Task 2: Booking Engine Bug Fixes

# Bug log

Write one row per bug you fixed. A "bug" is one root cause; one complaint can point to two bugs,
and two complaints can point to the same bug.

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
| --- | --- | --- | --- | --- | --- |
| 1 | C2 | Vijay Nagar's board says "Fri-Sat open till 12", but the site showed no 11 pm slot on Saturday. The last slot was 10 pm - 11 pm (17 slots instead of 18). | `src/slots.js`, `openHours()`: it always used the venue's normal `closes` time (23:00). It never read `lateClose` from `data/venues.json`, which says Vijay Nagar closes at 24:00 on Fridays and Saturdays (rules section 1). | When the date is one of the `lateClose.days`, use `lateClose.closes` (24:00) as the closing time. The 23:00-24:00 slot now exists on Fridays and Saturdays at Vijay Nagar. Commit `d3f81eb`. | `test/slots.test.js`: "VN-C1 on a Saturday also has the late 23:00 slot" |
| 2 | C3 | A Thursday 5 pm game was charged Rs 800 (off-peak) instead of Rs 1,400 (peak). | `src/pricing.js`, `priceFor()`: the peak check was `hour > 17`, so 17:00 was not counted as peak. The rules (section 2) say peak is slots that start at 17:00-22:00. It was an off-by-one error. | Changed `hour > 17` to `hour >= 17`. Commit `c3aaaef`. | `test/pricing.test.js`: "weekday box cricket: off-peak before 17:00, peak from 17:00" |
| 3 | C5 | Typing the number as `+91 98xxx xxxxx` gave "Please give a valid 10-digit Indian mobile number". It only worked without the +91. | `src/phone.js`, `normalisePhone()`: it only removed spaces, then expected exactly 10 digits. It did not remove hyphens or a leading `+91`, `91` or `0`, as the rules (section 4) require. | Remove spaces and hyphens, then a leading `+91`, or `91` if 12 digits are left, or `0` if 11 digits are left. Then check for 10 digits starting with 6-9. All 11 example formats in the rules now give the same 10 digits, so the hold limit also sees one person. Commit `0a1436b`. | `test/holds.test.js`: "one phone number may hold at most 2 slots at a time, however it is written" |

| 4 | C4 | Special dates such as the finals night on 3 Dec had no surcharge. | `src/pricing.js`, `priceFor()`: `special-dates.json` holds objects `{ date, label }`, but the code did `special.dates.includes(date)`, comparing a text with objects, which is never true. | Build a `Set` of the `date` fields and check `SPECIAL_DATES.has(date)`. The file is now read once at start-up, as the rules allow (section 2). Commit `a99abcb`. | `test/pricing.test.js`: "a special date on a weekday adds Rs 200" |
| 5 | C4 | A Saturday slot showed the weekday price, and a Monday slot showed Rs 1,000 instead of Rs 800. | `src/pricing.js`, `priceFor()`: `new Date(date).getDay()` reads the date as midnight UTC and then gives the weekday in the computer's time zone. On the US server, Saturday became Friday and Monday became Sunday. | Use `weekdayOf(date)` from `src/ist.js`, which never depends on the computer's time zone. Commit `a99abcb`. | `test/pricing.test.js`: "Saturday adds Rs 200 to every slot" and "a Monday is not a weekend" |
| 6 | C10 | On the US server, slots that had already started still showed "free" and could be held (the 3 pm slot was held at 4:10 pm). | `src/slots.js`, `slotStartMs()`: `new Date('2026-12-17T15:00:00')` is read in the computer's own time zone, so on a US server the slot seemed to start about 13 hours later. Both the 60-minute notice check and the grid used it. | Use `istMs(date, hour)` from `src/ist.js` (always India time). Commit `bd3bc08`. | `test/holds.test.js`: "a slot that has already started cannot be held"; `test/slots.test.js`: "slots that start in less than 60 minutes show as closed" |
| 7 | C9 | The page showed Rs 160,000 for one hour of football instead of Rs 1,600. | `public/format.js`, `formatRupees()`: it printed the paise number as rupees (no division by 100) and used US grouping (`toLocaleString('en-US')`). | Divide by 100, group the Indian way (last 3 digits, then groups of 2: 1,23,45,678), and show paise only when they are not zero. Commit `810698e`. | `test/format.test.js`: "paise are shown as rupees", "large amounts use Indian grouping (lakh and crore)", "paise are shown only when they are not zero" |
| 8 | C6, C7, C8 | A held slot stayed "held" for over an hour (C6). A customer still "held 2 slots" hours later and could not hold a new one (C7). A hold was confirmed 25 minutes after it was made (C8). | `src/holds.js` (`createHold()`, `confirmHold()`) and `src/slots.js` (`gridFor()`): a hold keeps `status = 'active'` in the database after its 10 minutes, and every query only looked at `status`, never at `expires_at`. | A hold counts as active only while `expires_at > now`: in the hold limit, the "is the slot taken" check and the grid. Confirming at or after `expires_at` gives `410 HOLD_EXPIRED`. Commit `7aabfdc`. | `test/holds.test.js`: "when a hold expires, the slot is free again" and "confirming at or after expiry gives 410 HOLD_EXPIRED" |
| 9 | C8 | One customer got two booking references for one game after tapping Confirm twice. | `src/holds.js`, `confirmHold()`: it never checked whether the hold was already confirmed; every call inserted a new booking. | If the hold is already confirmed, return its existing booking (same `bookingRef`, `200`). Commit `75a5016`. | `test/holds.test.js`: "confirming twice returns the same booking (safe to retry)" |
| 10 | C1 | Two groups came for Box 1 at 8 pm, both with a "Booked" message. | `src/holds.js`, `createHold()`: it checked "is anyone holding this slot?" in JavaScript, then did `await priceFor()` (which read a file), and only then inserted. Requests that arrived together all passed the check before any of them inserted. Nothing in the database stopped two holds on one slot. | New migration `002_slot_claims.sql` (see below). `createHold()` inserts the hold and claims the slot in one `BEGIN IMMEDIATE` transaction with no `await` in between; `priceFor()` is synchronous now. Commit `75a5016`. | `test/holds.test.js`: "twenty people press Hold on the same slot at the same moment: exactly one wins"; `test/my-rules.test.js`: "rule 8: the database itself refuses a second claim on one slot" |

## Test results

| | Tests | Pass | Fail |
| --- | --- | --- | --- |
| Before (starter code) | 39 | 22 | **17** |
| After bugs 1-3 (C2, C3, C5) | 39 | 25 | 14 |
| After bugs 4-5 (C4) | 39 | 30 | 9 |
| After bug 6 (C10) | 39 | 33 | 6 |
| After bug 7 (C9) | 39 | 36 | 3 |
| After bug 8 (C6, C7) | 39 | 38 | 1 |
| After bugs 9-10 (C1, C8) | 39 | 39 | **0** |
| With my own tests in `test/my-rules.test.js` | 46 | 46 | **0** |

The provided tests run as if the server were in California (`America/Los_Angeles`), so they also prove
that the results do not depend on the computer's time zone.

## Screenshots

[`docs/screenshot-booking.png`](docs/screenshot-booking.png): Saturday 19 December, Vijay Nagar Cricket box 1, after
holding and confirming the 8 pm slot. The 11 pm slot is there at ₹1,200 and 6 pm costs ₹1,600.
The booking itself: [`screenshots/booking-confirmed.png`](screenshots/booking-confirmed.png).

Before and after for the first three complaints are in [`screenshots/`](screenshots/), taken with `npm run demo`
(clock at Friday 18 Dec 2026, 16:30 IST). The "after" pictures were taken before bug 7 was fixed, so their
prices still show 100 times too high (for example ₹80,000 instead of ₹800).

| Complaint | Before | After |
| --- | --- | --- |
| C2: 11 pm slot on Saturday 19 Dec, Vijay Nagar | [before](screenshots/before-C2-saturday-11pm-slot.png) | [after](screenshots/after-C2-saturday-11pm-slot.png) |
| C3: 5 pm price on Thursday 24 Dec | [before](screenshots/before-C3-thursday-5pm-price.png) | [after](screenshots/after-C3-thursday-5pm-price.png) |
| C5: hold with `+91 98260 12345` | [before](screenshots/before-C5-phone-with-plus91.png) | [after](screenshots/after-C5-phone-with-plus91.png) |

## The migration I added

`db/migrations/002_slot_claims.sql` creates the table `slot_claims` with `slot_id` as its **primary key**,
so the database holds at most one claim per slot. Every hold must claim its slot in the same transaction
that inserts it. The claim is an `INSERT ... ON CONFLICT (slot_id) DO UPDATE ... WHERE` the old claim is
unconfirmed and expired. If the slot is still held or booked, the database changes nothing, and the
hold is rolled back with `409 SLOT_TAKEN`. Confirming marks the claim as confirmed, and releasing deletes it.
The migration also creates claims for holds that already exist in the live database. `001_create_tables.sql`
is unchanged.

Why a JavaScript check alone could not stop double bookings: between "is anyone holding this slot?"
and the `INSERT`, the old code waited (`await`) for the price file. Other requests ran in that gap
and passed the same check. Two copies of the server on one database file have the same problem even
without an `await`, because each copy only sees its own JavaScript. A primary key is checked by SQLite
itself on every insert, whatever code or server does the insert.

## Replay results

- Self-check day 2026-11-28: `Every response matches what was expected.` (fingerprint `43ce276db1`)
- Proof day 2026-12-05: `fingerprint c81cc53bd3`

Both summaries are in [`replay-output/`](replay-output/).

## One thing I learned

Code that looks right on a laptop in India can be wrong on a server somewhere else: `new Date('2026-12-19')`
and `getDay()` quietly use the computer's time zone, and three of these bugs came from that. I also
learned that a check in code is not a lock: only the database can make sure two people never get
the same slot.
