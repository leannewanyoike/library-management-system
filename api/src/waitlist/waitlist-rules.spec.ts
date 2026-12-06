import {
  availableCopiesForWaitlist,
  canAcceptOffer,
  isOfferExpired,
  joinWaitlistError,
  offerExpiresAt,
  orderQueue,
  queuePosition,
  WAITLIST_OFFER_HOURS,
} from './waitlist-rules';

const joinInput = {
  totalCopies: 1,
  copiesInUse: 1,
  offeredCopies: 0,
  hasOpenBorrowRequest: false,
  hasActiveEntry: false,
};

describe('waitlist rules', () => {
  it('R1: refuses to queue when a copy is free', () => {
    expect(joinWaitlistError({ ...joinInput, totalCopies: 2 })).toBe(
      'A copy is available: request it instead',
    );
    expect(joinWaitlistError(joinInput)).toBeNull();
  });

  it('R2: refuses a second active entry for the same book', () => {
    expect(joinWaitlistError({ ...joinInput, hasActiveEntry: true })).toBe(
      'You are already on the waitlist for this book',
    );
  });

  it('R3: refuses when the patron already has an open borrow request', () => {
    expect(
      joinWaitlistError({ ...joinInput, hasOpenBorrowRequest: true }),
    ).toBe('You already have an open borrow request for this book');
  });

  it('R4: orders the queue by createdAt, then id', () => {
    const early = { id: 2, createdAt: new Date('2026-12-01T10:00:00Z') };
    const sameTimeLowerId = {
      id: 1,
      createdAt: new Date('2026-12-01T10:00:00Z'),
    };
    const late = { id: 3, createdAt: new Date('2026-12-01T11:00:00Z') };

    expect(orderQueue([late, early, sameTimeLowerId]).map((e) => e.id)).toEqual(
      [1, 2, 3],
    );
    expect(queuePosition(0)).toBe(1);
    expect(queuePosition(3)).toBe(4);
  });

  it('R5: an offer expires 48 hours after the copy is freed', () => {
    const now = new Date('2026-12-06T09:00:00Z');
    expect(offerExpiresAt(now).toISOString()).toBe(
      new Date(
        now.getTime() + WAITLIST_OFFER_HOURS * 60 * 60 * 1000,
      ).toISOString(),
    );
  });

  it('R6: an OFFERED entry holds a copy, so it reduces availability', () => {
    expect(availableCopiesForWaitlist(2, 1, 0)).toBe(1);
    expect(availableCopiesForWaitlist(2, 1, 1)).toBe(0);
  });

  it('R7/R8: only a live OFFERED entry can be accepted; the rest have expired', () => {
    const now = new Date('2026-12-06T09:00:00Z');
    const live = {
      status: 'OFFERED' as const,
      offerExpiresAt: new Date('2026-12-07T09:00:00Z'),
    };
    const expired = {
      status: 'OFFERED' as const,
      offerExpiresAt: new Date('2026-12-06T08:59:59Z'),
    };

    expect(canAcceptOffer(live, now)).toBe(true);
    expect(isOfferExpired(live, now)).toBe(false);
    expect(isOfferExpired(expired, now)).toBe(true);
    expect(canAcceptOffer(expired, now)).toBe(false);
    expect(
      canAcceptOffer({ status: 'WAITING', offerExpiresAt: null }, now),
    ).toBe(false);
  });
});
