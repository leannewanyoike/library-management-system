import type { BorrowStatus } from '@prisma/client';

export interface BorrowSnapshot {
  status: BorrowStatus;
  dueDate: Date | null;
}

/**
 * Turn the copies of a book and its active borrow requests into the numbers a
 * patron needs before pressing "Borrow": how many copies are free, how many are
 * set aside for pickup, how many are out, and when the next one is due back.
 * OFFERED waitlist entries also hold a copy, so they reduce availability.
 */
export function summarizeAvailability(
  totalCopies: number,
  requests: BorrowSnapshot[],
  offeredCopies = 0,
) {
  let reservedCopies = 0;
  let onLoanCopies = 0;
  let pendingRequests = 0;
  let nextDueDate: Date | null = null;

  for (const request of requests) {
    switch (request.status) {
      case 'APPROVED':
        reservedCopies++;
        break;
      case 'BORROWED':
      case 'OVERDUE':
        onLoanCopies++;
        if (
          request.dueDate &&
          (!nextDueDate || request.dueDate < nextDueDate)
        ) {
          nextDueDate = request.dueDate;
        }
        break;
      case 'REQUESTED':
        pendingRequests++;
        break;
      default:
        break;
    }
  }

  // Never report a negative number if the catalog's totalCopies was lowered
  // after copies had already gone out.
  const availableCopies = Math.max(
    0,
    totalCopies - reservedCopies - onLoanCopies - offeredCopies,
  );

  return {
    totalCopies,
    availableCopies,
    reservedCopies,
    onLoanCopies,
    pendingRequests,
    isAvailable: availableCopies > 0,
    nextDueDate,
  };
}
