# Task 2: Booking Engine Bug Fixes

Khelbaadi Turfs (fictional) slot booking site. Torodo Full Stack Development internship, Task 2.

Three customer complaints fixed, one commit each:

| Complaint | Problem | Fix |
| --- | --- | --- |
| C2 | No 11 pm slot at Vijay Nagar on Fridays and Saturdays | `src/slots.js` now uses the late closing time |
| C3 | 5 pm charged off-peak (Rs 800) instead of peak (Rs 1,400) | `src/pricing.js`: peak starts at 17:00 (`>=` not `>`) |
| C5 | Phone numbers with +91 were refused | `src/phone.js` now removes +91, 91, 0, spaces and hyphens |

- **Bug log:** [BUGLOG.md](BUGLOG.md)
- **Screenshots before and after:** [screenshots/](screenshots/)
- **Tests:** 17 failing before, 14 failing after (39 tests in all). No new test fails.

## Run it

Needs Node.js 22.13 or newer. No npm packages.

```sh
npm test        # run the tests
npm run demo    # open http://localhost:3000 (clock starts Fri 18 Dec 2026, 16:30 IST)
```
