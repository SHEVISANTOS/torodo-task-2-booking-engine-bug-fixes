// Slot prices in paise. booking-rules.md section 2.
import { readFileSync } from 'node:fs';
import { weekdayOf } from './ist.js';

const BASE_PAISE = {
  box_cricket: { offPeak: 80000, peak: 140000, late: 100000 },
  football_5: { offPeak: 100000, peak: 160000, late: 100000 },
};

// Read once when the server starts (rules section 2: the office restarts the server
// after editing the file). Each entry is { date, label }, so keep just the dates.
const special = JSON.parse(readFileSync(new URL('../data/special-dates.json', import.meta.url), 'utf8'));
const SURCHARGE_PAISE = special.surchargePaise;
const SPECIAL_DATES = new Set(special.dates.map((d) => d.date));

/** Price in paise of the one-hour slot starting at `hour` (IST) on `date` (YYYY-MM-DD). */
export function priceFor(pitch, date, hour) {
  const table = BASE_PAISE[pitch.sport];
  let price = table.offPeak;
  if (hour >= 17) price = table.peak;
  if (hour >= 23) price = table.late;

  // Weekday of the date itself (India), never the computer's time zone.
  const day = weekdayOf(date);
  if (day === 'Sat' || day === 'Sun' || SPECIAL_DATES.has(date)) {
    price += SURCHARGE_PAISE;
  }
  return price;
}
