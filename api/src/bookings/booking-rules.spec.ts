import { validateBookingSlot } from './booking-rules';

// 2026-03-10 09:00 in Nairobi (UTC+3) is 06:00 UTC
const now = new Date('2026-03-10T06:00:00Z');
const tz = 'Africa/Nairobi';

describe('validateBookingSlot', () => {
  it('accepts a valid future slot', () => {
    expect(
      validateBookingSlot(
        { date: '2026-03-11', startTime: '10:00', endTime: '12:00' },
        now,
        tz,
      ),
    ).toBeNull();
  });

  it('accepts later today, in the library time zone', () => {
    expect(
      validateBookingSlot(
        { date: '2026-03-10', startTime: '09:30', endTime: '10:30' },
        now,
        tz,
      ),
    ).toBeNull();
  });

  it('rejects a time that has already passed today', () => {
    expect(
      validateBookingSlot(
        { date: '2026-03-10', startTime: '08:30', endTime: '09:30' },
        now,
        tz,
      ),
    ).toMatch(/future/);
  });

  it('rejects an end before the start', () => {
    expect(
      validateBookingSlot(
        { date: '2026-03-11', startTime: '14:00', endTime: '13:00' },
        now,
        tz,
      ),
    ).toMatch(/after/);
  });

  it('rejects slots outside opening hours or longer than 3 hours', () => {
    expect(
      validateBookingSlot(
        { date: '2026-03-11', startTime: '07:00', endTime: '09:00' },
        now,
        tz,
      ),
    ).toMatch(/between/);
    expect(
      validateBookingSlot(
        { date: '2026-03-11', startTime: '10:00', endTime: '13:30' },
        now,
        tz,
      ),
    ).toMatch(/at most/);
  });

  it('rejects impossible dates', () => {
    expect(
      validateBookingSlot(
        { date: '2026-02-30', startTime: '10:00', endTime: '11:00' },
        now,
        tz,
      ),
    ).toMatch(/not a valid date/);
  });
});
