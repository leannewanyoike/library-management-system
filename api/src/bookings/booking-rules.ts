export const OPENING_TIME = '08:00';
export const CLOSING_TIME = '20:00';
export const MAX_BOOKING_MINUTES = 3 * 60;

/** The library's own time zone, so "today" means today in the library, not on the server */
export const LIBRARY_TIMEZONE =
  process.env.LIBRARY_TIMEZONE ?? 'Africa/Nairobi';

export const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/** "YYYY-MM-DD" and "HH:MM" for `now` in the library's time zone */
export function libraryNow(now: Date, timeZone = LIBRARY_TIMEZONE) {
  const date = now.toLocaleDateString('en-CA', { timeZone }); // en-CA formats as YYYY-MM-DD
  const time = now.toLocaleTimeString('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return { date, time };
}

export function isRealDate(date: string): boolean {
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(date);
}

/**
 * Checks a requested slot against the library's rules. Returns an error message,
 * or null if the slot is allowed. Pure: `now` is passed in, so it's easy to test.
 */
export function validateBookingSlot(
  slot: { date: string; startTime: string; endTime: string },
  now: Date,
  timeZone = LIBRARY_TIMEZONE,
): string | null {
  const { date, startTime, endTime } = slot;
  if (!isRealDate(date)) return `${date} is not a valid date`;
  if (endTime <= startTime) return 'endTime must be after startTime';
  if (startTime < OPENING_TIME || endTime > CLOSING_TIME) {
    return `Bookings must be between ${OPENING_TIME} and ${CLOSING_TIME}`;
  }
  if (toMinutes(endTime) - toMinutes(startTime) > MAX_BOOKING_MINUTES) {
    return `Bookings can be at most ${MAX_BOOKING_MINUTES / 60} hours`;
  }
  const today = libraryNow(now, timeZone);
  if (date < today.date || (date === today.date && startTime <= today.time)) {
    return 'You can only book a time in the future';
  }
  return null;
}
