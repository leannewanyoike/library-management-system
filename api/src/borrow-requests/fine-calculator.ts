const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Default fine per day late, in KES. Override with FINE_RATE_PER_DAY in .env. */
export const DEFAULT_FINE_RATE_PER_DAY = 10;

/**
 * Overdue fine for a book returned at `returnDate` that was due at `dueDate`.
 *
 * A pure function: no database, no clock, no side effects. The same inputs always
 * give the same result, which is what makes it easy to unit test.
 *
 * Any part of a day late counts as a full day (1 hour late = 1 day's fine).
 * Returning on time or early costs nothing.
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number = DEFAULT_FINE_RATE_PER_DAY,
): number {
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a non-negative number');
  }
  const daysLate = Math.max(
    0,
    Math.ceil((returnDate.getTime() - dueDate.getTime()) / MS_PER_DAY),
  );
  return daysLate * ratePerDay;
}
