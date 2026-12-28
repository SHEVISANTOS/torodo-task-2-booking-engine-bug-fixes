# Task 2: Booking Engine Bug Fixes

# Bug log

Write one row per bug you fixed. A "bug" is one root cause; one complaint can point to two bugs,
and two complaints can point to the same bug.

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
| --- | --- | --- | --- | --- | --- |
| 1 | C2 | Vijay Nagar's board says "Fri-Sat open till 12", but the site showed no 11 pm slot on Saturday. The last slot was 10 pm - 11 pm (17 slots instead of 18). | `src/slots.js`, `openHours()`: it always used the venue's normal `closes` time (23:00). It never read `lateClose` from `data/venues.json`, which says Vijay Nagar closes at 24:00 on Fridays and Saturdays (rules section 1). | When the date is one of the `lateClose.days`, use `lateClose.closes` (24:00) as the closing time. The 23:00-24:00 slot now exists on Fridays and Saturdays at Vijay Nagar. Commit `d3f81eb`. | `test/slots.test.js`: "VN-C1 on a Saturday also has the late 23:00 slot" |
| 2 | C3 | A Thursday 5 pm game was charged Rs 800 (off-peak) instead of Rs 1,400 (peak). | `src/pricing.js`, `priceFor()`: the peak check was `hour > 17`, so 17:00 was not counted as peak. The rules (section 2) say peak is slots that start at 17:00-22:00. It was an off-by-one error. | Changed `hour > 17` to `hour >= 17`. Commit `c3aaaef`. | `test/pricing.test.js`: "weekday box cricket: off-peak before 17:00, peak from 17:00" |
| 3 | C5 | Typing the number as `+91 98xxx xxxxx` gave "Please give a valid 10-digit Indian mobile number". It only worked without the +91. | `src/phone.js`, `normalisePhone()`: it only removed spaces, then expected exactly 10 digits. It did not remove hyphens or a leading `+91`, `91` or `0`, as the rules (section 4) require. | Remove spaces and hyphens, then a leading `+91`, or `91` if 12 digits are left, or `0` if 11 digits are left. Then check for 10 digits starting with 6-9. All 11 example formats in the rules now give the same 10 digits, so the hold limit also sees one person. Commit `0a1436b`. | `test/holds.test.js`: "one phone number may hold at most 2 slots at a time, however it is written" |

## Test results

| | Tests | Pass | Fail |
| --- | --- | --- | --- |
| Before (starter code) | 39 | 22 | **17** |
| After fix 1 (C2) | 39 | 23 | 16 |
| After fix 2 (C3) | 39 | 24 | 15 |
| After fix 3 (C5) | 39 | 25 | **14** |

No new test fails: all 14 remaining failures were already failing in the starter code. They belong
to other complaints (weekend surcharge and time zone, hold expiry, notice period, double booking,
money formatting) that are outside the three bugs of this task.

## Screenshots

In [`screenshots/`](screenshots/). They were taken with `npm run demo` (clock at Friday 18 Dec 2026, 16:30 IST).

| Complaint | Before | After |
| --- | --- | --- |
| C2: 11 pm slot on Saturday 19 Dec, Vijay Nagar | [before](screenshots/before-C2-saturday-11pm-slot.png) | [after](screenshots/after-C2-saturday-11pm-slot.png) |
| C3: 5 pm price on Thursday 24 Dec | [before](screenshots/before-C3-thursday-5pm-price.png) | [after](screenshots/after-C3-thursday-5pm-price.png) |
| C5: hold with `+91 98260 12345` | [before](screenshots/before-C5-phone-with-plus91.png) | [after](screenshots/after-C5-phone-with-plus91.png) |

Note: the page shows prices like "₹80,000" where it should show "₹800". This is a separate bug
in `public/format.js` (paise shown as rupees, test "paise are shown as rupees"). It is not one of
the three complaints in this task, so it is left for later. The prices from the API are correct.

## The migration I added

Not part of this task (the certificate steps cover C2, C3 and C5 only). No migration was added.

## Replay results

Not part of this task.

## One thing I learned

Small boundary mistakes cause real customer problems: `>` instead of `>=` cost the owner Rs 600 per
5 pm game, and ignoring one field in the config file hid an hour of bookings. Reading the written
rules first, then checking the code line by line against them, found all three bugs quickly.
