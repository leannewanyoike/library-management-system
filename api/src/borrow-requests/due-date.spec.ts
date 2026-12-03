import { endOfLibraryDay } from './due-date';
import { calculateFine } from './fine-calculator';

describe('endOfLibraryDay', () => {
  const now = new Date('2026-03-10T06:00:00Z'); // 09:00 in Nairobi

  it('returns 23:59:59.999 Nairobi time (20:59:59.999 UTC)', () => {
    expect(
      endOfLibraryDay(now, { daysFromNow: 14 }, 'Africa/Nairobi').toISOString(),
    ).toBe('2026-03-24T20:59:59.999Z');
  });

  it('accepts an explicit date', () => {
    expect(
      endOfLibraryDay(
        now,
        { date: '2026-04-01' },
        'Africa/Nairobi',
      ).toISOString(),
    ).toBe('2026-04-01T20:59:59.999Z');
  });

  it('makes "3 days late" cost 3 days, whatever time the book comes back', () => {
    const due = endOfLibraryDay(now, { date: '2026-03-07' }, 'Africa/Nairobi');
    expect(calculateFine(due, new Date('2026-03-10T05:01:00Z'))).toBe(30); // 08:01 Nairobi
    expect(calculateFine(due, new Date('2026-03-10T20:00:00Z'))).toBe(30); // 23:00 Nairobi
  });
});
