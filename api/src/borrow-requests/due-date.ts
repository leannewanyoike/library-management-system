import { LIBRARY_TIMEZONE } from '../bookings/booking-rules';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Minutes the time zone is ahead of UTC at `at` (e.g. +180 for Africa/Nairobi) */
function utcOffsetMinutes(at: Date, timeZone: string): number {
  const inZone = new Date(at.toLocaleString('en-US', { timeZone }));
  const inUtc = new Date(at.toLocaleString('en-US', { timeZone: 'UTC' }));
  return Math.round((inZone.getTime() - inUtc.getTime()) / 60000);
}

/**
 * 23:59:59.999 (library time) on the day that is `daysFromNow` days after `now`,
 * or on `date` ("YYYY-MM-DD") if given. Books are due by closing of their due day,
 * so a book is only "1 day late" once that whole day has passed.
 */
export function endOfLibraryDay(
  now: Date,
  { daysFromNow = 0, date }: { daysFromNow?: number; date?: string } = {},
  timeZone = LIBRARY_TIMEZONE,
): Date {
  const day =
    date ??
    new Date(now.getTime() + daysFromNow * DAY_MS).toLocaleDateString('en-CA', {
      timeZone,
    });
  const utcEnd = new Date(`${day}T23:59:59.999Z`);
  return new Date(
    utcEnd.getTime() - utcOffsetMinutes(utcEnd, timeZone) * 60000,
  );
}
