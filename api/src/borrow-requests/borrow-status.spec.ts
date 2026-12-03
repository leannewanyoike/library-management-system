import { canTransition } from './borrow-status';

describe('canTransition', () => {
  it('follows the normal lifecycle', () => {
    expect(canTransition('REQUESTED', 'APPROVED')).toBe(true);
    expect(canTransition('APPROVED', 'BORROWED')).toBe(true);
    expect(canTransition('BORROWED', 'RETURNED')).toBe(true);
    expect(canTransition('BORROWED', 'OVERDUE')).toBe(true);
    expect(canTransition('OVERDUE', 'RETURNED')).toBe(true);
  });

  it('lets a librarian reject (cancel) a request before pickup', () => {
    expect(canTransition('REQUESTED', 'CANCELLED')).toBe(true);
    expect(canTransition('APPROVED', 'CANCELLED')).toBe(true);
  });

  it('refuses skipped steps and changes to finished requests', () => {
    expect(canTransition('REQUESTED', 'RETURNED')).toBe(false);
    expect(canTransition('BORROWED', 'CANCELLED')).toBe(false);
    expect(canTransition('RETURNED', 'BORROWED')).toBe(false);
    expect(canTransition('CANCELLED', 'APPROVED')).toBe(false);
  });
});
