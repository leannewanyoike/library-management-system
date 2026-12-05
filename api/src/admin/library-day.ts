import { LIBRARY_TIMEZONE } from '../bookings/booking-rules';

/**
 * The calendar date of `now` in library time, as the UTC-midnight Date that the
 * Booking.date column stores. Using the library time zone (not the server's)
 * keeps "today's bookings" correct around midnight.
 */
export function startOfLibraryDay(
  now: Date,
  timeZone = LIBRARY_TIMEZONE,
): Date {
  const day = now.toLocaleDateString('en-CA', { timeZone });
  return new Date(`${day}T00:00:00.000Z`);
}
