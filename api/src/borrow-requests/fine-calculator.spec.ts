import { calculateFine, DEFAULT_FINE_RATE_PER_DAY } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 when returned on time', () => {
    const due = new Date('2026-01-10T12:00:00Z');
    const returned = new Date('2026-01-10T12:00:00Z');
    expect(calculateFine(due, returned)).toBe(0);
  });

  it('returns 0 when returned early', () => {
    const due = new Date('2026-01-10T12:00:00Z');
    const returned = new Date('2026-01-07T09:30:00Z');
    expect(calculateFine(due, returned)).toBe(0);
  });

  it('charges for each day late', () => {
    const due = new Date('2026-01-10');
    const returned = new Date('2026-01-13');
    expect(calculateFine(due, returned)).toBe(30);
  });

  it('counts part of a day late as a full day', () => {
    const due = new Date('2026-01-10T12:00:00Z');
    const returned = new Date('2026-01-10T13:00:00Z');
    expect(calculateFine(due, returned)).toBe(DEFAULT_FINE_RATE_PER_DAY);
  });

  it('uses a custom rate per day', () => {
    const due = new Date('2026-01-10');
    const returned = new Date('2026-01-12');
    expect(calculateFine(due, returned, 25)).toBe(50);
  });

  it('rejects a negative rate', () => {
    expect(() => calculateFine(new Date(), new Date(), -5)).toThrow(RangeError);
  });
});
