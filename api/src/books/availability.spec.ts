import { summarizeAvailability } from './availability';

describe('summarizeAvailability', () => {
  const dueSoon = new Date('2026-12-10T23:59:59.999Z');
  const dueLater = new Date('2026-12-20T23:59:59.999Z');

  it('reports every copy as available when nobody has requested the book', () => {
    expect(summarizeAvailability(3, [])).toEqual({
      totalCopies: 3,
      availableCopies: 3,
      reservedCopies: 0,
      onLoanCopies: 0,
      pendingRequests: 0,
      isAvailable: true,
      nextDueDate: null,
    });
  });

  it('separates copies set aside for pickup from copies on loan', () => {
    const result = summarizeAvailability(4, [
      { status: 'APPROVED', dueDate: null },
      { status: 'BORROWED', dueDate: dueSoon },
      { status: 'OVERDUE', dueDate: dueLater },
    ]);

    expect(result.reservedCopies).toBe(1);
    expect(result.onLoanCopies).toBe(2);
    expect(result.availableCopies).toBe(1);
    expect(result.isAvailable).toBe(true);
  });

  it('counts unapproved requests without taking a copy off the shelf', () => {
    const result = summarizeAvailability(1, [
      { status: 'REQUESTED', dueDate: null },
    ]);

    expect(result.pendingRequests).toBe(1);
    expect(result.availableCopies).toBe(1);
  });

  it('reports the earliest due date among books that are out', () => {
    const result = summarizeAvailability(5, [
      { status: 'BORROWED', dueDate: dueLater },
      { status: 'OVERDUE', dueDate: dueSoon },
    ]);

    expect(result.nextDueDate).toEqual(dueSoon);
  });

  it('counts OFFERED waitlist copies as in use', () => {
    const result = summarizeAvailability(
      2,
      [{ status: 'BORROWED', dueDate: dueSoon }],
      1,
    );

    expect(result.onLoanCopies).toBe(1);
    expect(result.availableCopies).toBe(0);
    expect(result.isAvailable).toBe(false);
  });

  it('never reports negative availability if totalCopies was lowered', () => {
    const result = summarizeAvailability(1, [
      { status: 'BORROWED', dueDate: dueSoon },
      { status: 'BORROWED', dueDate: dueLater },
    ]);

    expect(result.availableCopies).toBe(0);
    expect(result.isAvailable).toBe(false);
  });
});
