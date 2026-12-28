# Task 2: Booking Engine Bug Fixes

Khelbaadi Turfs (fictional) slot booking site. Torodo Full Stack Development internship, Task 2.

All ten soft-launch complaints are fixed: 10 bugs in the server and the booking page.

| Bug | Complaint | Problem | Fixed in |
| --- | --- | --- | --- |
| 1 | C2 | No 11 pm slot at Vijay Nagar on Fridays and Saturdays | `src/slots.js` |
| 2 | C3 | 5 pm charged off-peak instead of peak | `src/pricing.js` |
| 3 | C5 | Phone numbers with +91 were refused | `src/phone.js` |
| 4 | C4 | Special dates had no surcharge | `src/pricing.js` |
| 5 | C4 | Weekend surcharge on the wrong days on a US server | `src/pricing.js` |
| 6 | C10 | Slots that had started could still be held on a US server | `src/slots.js` |
| 7 | C9 | Prices shown 100 times too high | `public/format.js` |
| 8 | C6, C7, C8 | Expired holds still blocked the slot and the hold limit | `src/holds.js`, `src/slots.js` |
| 9 | C8 | Confirming twice made two bookings | `src/holds.js` |
| 10 | C1 | Two groups booked the same slot | `src/holds.js`, new migration `db/migrations/002_slot_claims.sql` |

- **Bug log:** [BUGLOG.md](BUGLOG.md)
- **Screenshots:** [docs/screenshot-booking.png](docs/screenshot-booking.png) and before/after in [screenshots/](screenshots/)
- **Tests:** 17 of 39 failing at the start, 0 failing now. 46 tests in all, with 7 of my own in `test/my-rules.test.js`.
- **Replays:** self-check day matches every expected response (fingerprint `43ce276db1`); proof day fingerprint `c81cc53bd3`. Summaries in [replay-output/](replay-output/).

## Run it

Needs Node.js 22.13 or newer. No npm packages.

```sh
npm test        # run the tests
npm run demo    # open http://localhost:3000 (clock starts Fri 18 Dec 2026, 16:30 IST)
```
