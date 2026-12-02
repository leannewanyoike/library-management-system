import { Prisma } from '../generated/prisma/client';

// Prisma error codes we translate into HTTP errors.
// P2002 = unique constraint failed, P2003 = foreign key constraint failed,
// P2025 = record to update/delete not found.
export function isPrismaError(
  error: unknown,
  code: 'P2002' | 'P2003' | 'P2025',
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
