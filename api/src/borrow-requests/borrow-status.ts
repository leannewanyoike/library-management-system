import type { BorrowStatus } from '../generated/prisma/client';

/**
 * Which status changes a librarian may make. Anything not listed is refused,
 * so a request can't, for example, jump from REQUESTED straight to RETURNED.
 *
 *   REQUESTED -> APPROVED -> BORROWED -> RETURNED
 *       |            |           |
 *       v            v           v
 *   CANCELLED    CANCELLED    OVERDUE -> RETURNED
 */
export const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  REQUESTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['BORROWED', 'CANCELLED'],
  BORROWED: ['RETURNED', 'OVERDUE'],
  OVERDUE: ['RETURNED'],
  RETURNED: [],
  CANCELLED: [],
};

export function canTransition(from: BorrowStatus, to: BorrowStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** Statuses in which a copy of the book is reserved for, or held by, a patron */
export const ACTIVE_STATUSES: BorrowStatus[] = [
  'REQUESTED',
  'APPROVED',
  'BORROWED',
  'OVERDUE',
];

/** Statuses in which a physical copy is off the shelf (or set aside for pickup) */
export const COPY_IN_USE_STATUSES: BorrowStatus[] = [
  'APPROVED',
  'BORROWED',
  'OVERDUE',
];
