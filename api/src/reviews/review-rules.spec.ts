import { canModifyReview } from './review-rules';

describe('canModifyReview', () => {
  const review = { userId: 7 };

  it('lets the author edit or delete their own review', () => {
    expect(canModifyReview({ userId: 7, role: 'PATRON' }, review)).toBe(true);
  });

  it('refuses other patrons', () => {
    expect(canModifyReview({ userId: 8, role: 'PATRON' }, review)).toBe(false);
  });

  it('lets a librarian moderate any review', () => {
    expect(canModifyReview({ userId: 99, role: 'LIBRARIAN' }, review)).toBe(
      true,
    );
  });
});
