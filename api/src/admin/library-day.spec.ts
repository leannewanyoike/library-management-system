import { startOfLibraryDay } from './library-day';

describe('startOfLibraryDay', () => {
  it('uses the library calendar date, not the UTC date', () => {
    // 21:30 UTC is already 00:30 the next day in Nairobi (UTC+3)
    expect(startOfLibraryDay(new Date('2026-12-05T21:30:00.000Z'))).toEqual(
      new Date('2026-12-06T00:00:00.000Z'),
    );
  });

  it('stays on the same date before midnight in the library time zone', () => {
    // 20:30 UTC is 23:30 the same day in Nairobi
    expect(startOfLibraryDay(new Date('2026-12-05T20:30:00.000Z'))).toEqual(
      new Date('2026-12-05T00:00:00.000Z'),
    );
  });
});
