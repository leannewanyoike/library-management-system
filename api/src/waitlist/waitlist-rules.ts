import type { WaitlistStatus } from '@prisma/client';

/** How long a patron has to accept an offered copy. */
export const WAITLIST_OFFER_HOURS = 48;

/** Entries that are still in the queue or holding a copy. */
export const ACTIVE_WAITLIST_STATUSES: WaitlistStatus[] = [
  'WAITING',
  'OFFERED',
];

export interface JoinWaitlistInput {
  totalCopies: number;
  /** Borrow requests in APPROVED, BORROWED or OVERDUE. */
  copiesInUse: number;
  /** Waitlist entries in OFFERED: each one is holding a copy. */
  offeredCopies: number;
  hasOpenBorrowRequest: boolean;
  hasActiveEntry: boolean;
}

/**
 * A copy is free when it is not reserved/on loan and not held by an offer.
 * REQUESTED borrow requests are deliberately excluded: they don't hold a copy.
 */
export function availableCopiesForWaitlist(
  totalCopies: number,
  copiesInUse: number,
  offeredCopies = 0,
): number {
  return Math.max(0, totalCopies - copiesInUse - offeredCopies);
}

/**
 * R1-R3: a patron can join only when every copy is taken, they have no open
 * borrow request for the book, and they aren't already on its waitlist.
 * Returns the message to show, or null when joining is allowed.
 */
export function joinWaitlistError(input: JoinWaitlistInput): string | null {
  if (input.hasOpenBorrowRequest) {
    return 'You already have an open borrow request for this book';
  }
  if (input.hasActiveEntry) {
    return 'You are already on the waitlist for this book';
  }
  if (
    availableCopiesForWaitlist(
      input.totalCopies,
      input.copiesInUse,
      input.offeredCopies,
    ) > 0
  ) {
    return 'A copy is available: request it instead';
  }
  return null;
}

/** R4: the new entry is behind every WAITING entry already in the queue. */
export function queuePosition(entriesAhead: number): number {
  return Math.max(0, entriesAhead) + 1;
}

/** R5: an offer lasts 48 hours from the moment the copy is freed. */
export function offerExpiresAt(now: Date, hours = WAITLIST_OFFER_HOURS): Date {
  return new Date(now.getTime() + hours * 60 * 60 * 1000);
}

export interface OfferSnapshot {
  status: WaitlistStatus;
  offerExpiresAt: Date | null;
}

/** R9: expiry is lazy, checked whenever the waitlist is read or written. */
export function isOfferExpired(entry: OfferSnapshot, now: Date): boolean {
  return (
    entry.status === 'OFFERED' &&
    !!entry.offerExpiresAt &&
    entry.offerExpiresAt.getTime() <= now.getTime()
  );
}

/** R7: only a live OFFERED entry can be accepted. */
export function canAcceptOffer(entry: OfferSnapshot, now: Date): boolean {
  return (
    entry.status === 'OFFERED' &&
    !!entry.offerExpiresAt &&
    entry.offerExpiresAt.getTime() > now.getTime()
  );
}

/** R4: queue order is createdAt ascending, then id ascending. */
export function orderQueue<T extends { createdAt: Date; id: number }>(
  entries: T[],
): T[] {
  return [...entries].sort((a, b) => {
    const byTime = a.createdAt.getTime() - b.createdAt.getTime();
    return byTime !== 0 ? byTime : a.id - b.id;
  });
}
