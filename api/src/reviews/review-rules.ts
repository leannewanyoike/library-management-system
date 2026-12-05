import type { Role } from '@prisma/client';

export interface ReviewActor {
  userId: number;
  role: Role;
}

export interface ReviewOwner {
  userId: number;
}

/**
 * A review belongs to the patron who wrote it. Librarians may also correct or
 * remove any review (for example, one that breaks the community guidelines).
 */
export function canModifyReview(
  actor: ReviewActor,
  review: ReviewOwner,
): boolean {
  return actor.role === 'LIBRARIAN' || actor.userId === review.userId;
}
