import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WaitlistService } from './waitlist.service';

// The service always runs its work inside prisma.$transaction(callback). These
// tests give it a fake transaction client so the risky rules can be exercised
// without a database.
function setup() {
  const tx = {
    book: { findUnique: jest.fn() },
    borrowRequest: {
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
    },
    waitlistEntry: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
  };
  const prisma = {
    $transaction: jest.fn((fn: (client: typeof tx) => unknown) => fn(tx)),
  };
  const service = new WaitlistService(prisma as unknown as PrismaService);
  return { service, tx };
}

describe('WaitlistService', () => {
  it('R1: refuses to join when a copy is free', async () => {
    const { service, tx } = setup();
    tx.book.findUnique.mockResolvedValue({ id: 1, totalCopies: 2 });
    tx.waitlistEntry.findMany.mockResolvedValue([]);
    tx.borrowRequest.findFirst.mockResolvedValue(null);
    tx.waitlistEntry.findFirst.mockResolvedValue(null);
    tx.borrowRequest.count.mockResolvedValue(0);
    tx.waitlistEntry.count.mockResolvedValue(0);

    await expect(service.join(7, { bookId: 1 })).rejects.toThrow(
      new ConflictException('A copy is available: request it instead'),
    );
    expect(tx.waitlistEntry.create).not.toHaveBeenCalled();
  });

  it('R4: returns the new queue position', async () => {
    const { service, tx } = setup();
    const createdAt = new Date('2026-12-06T09:00:00Z');
    tx.book.findUnique.mockResolvedValue({ id: 1, totalCopies: 1 });
    tx.waitlistEntry.findMany.mockResolvedValue([]);
    tx.borrowRequest.findFirst.mockResolvedValue(null);
    tx.waitlistEntry.findFirst.mockResolvedValue(null);
    tx.borrowRequest.count.mockResolvedValue(1);
    tx.waitlistEntry.count
      .mockResolvedValueOnce(0) // no OFFERED copies
      .mockResolvedValueOnce(2); // two WAITING entries ahead
    tx.waitlistEntry.create.mockResolvedValue({
      id: 10,
      userId: 7,
      bookId: 1,
      status: 'WAITING',
      createdAt,
      offeredAt: null,
      offerExpiresAt: null,
    });

    await expect(service.join(7, { bookId: 1 })).resolves.toMatchObject({
      id: 10,
      status: 'WAITING',
      position: 3,
    });
  });

  it('R5: offers the first WAITING entry a 48-hour hold', async () => {
    const { service, tx } = setup();
    const now = new Date('2026-12-06T09:00:00Z');
    tx.waitlistEntry.findMany.mockResolvedValue([]); // no stale offers
    tx.book.findUnique.mockResolvedValue({ totalCopies: 1 });
    tx.borrowRequest.count.mockResolvedValue(0);
    tx.waitlistEntry.count.mockResolvedValue(0);
    tx.waitlistEntry.findFirst.mockResolvedValue({ id: 11 });
    tx.waitlistEntry.update.mockResolvedValue({ id: 11, status: 'OFFERED' });

    await service.offerNext(tx as never, 1, now);

    expect(tx.waitlistEntry.update).toHaveBeenCalledWith({
      where: { id: 11 },
      data: {
        status: 'OFFERED',
        offeredAt: now,
        offerExpiresAt: new Date('2026-12-08T09:00:00Z'),
      },
    });
  });

  it('R6: does not offer a copy that is already in use or held', async () => {
    const { service, tx } = setup();
    tx.waitlistEntry.findMany.mockResolvedValue([]);
    tx.book.findUnique.mockResolvedValue({ totalCopies: 1 });
    tx.borrowRequest.count.mockResolvedValue(1);
    tx.waitlistEntry.count.mockResolvedValue(0);

    await expect(
      service.offerNext(tx as never, 1, new Date()),
    ).resolves.toBeNull();
    expect(tx.waitlistEntry.findFirst).not.toHaveBeenCalled();
  });

  it('R7: accepting an offer creates an APPROVED request, so the copy stays held', async () => {
    const { service, tx } = setup();
    const now = new Date('2026-12-06T09:00:00Z');
    const offered = {
      id: 12,
      userId: 7,
      bookId: 1,
      status: 'OFFERED',
      offerExpiresAt: new Date('2026-12-08T09:00:00Z'),
      book: { id: 1, title: 'Atomic Habits', author: 'James Clear' },
    };
    tx.waitlistEntry.findMany.mockResolvedValue([]); // no expired offers
    tx.waitlistEntry.findUnique.mockResolvedValue(offered);
    tx.borrowRequest.findFirst.mockResolvedValue(null);
    tx.borrowRequest.create.mockResolvedValue({ id: 40, status: 'APPROVED' });
    tx.waitlistEntry.update.mockResolvedValue({
      ...offered,
      status: 'FULFILLED',
    });

    const result = await service.accept(7, 12, now);

    // A REQUESTED request would not hold the copy: a patron who never queued
    // could be approved first and take it.
    expect(tx.borrowRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 7,
        bookId: 1,
        status: 'APPROVED',
      }),
    });
    expect(tx.waitlistEntry.update).toHaveBeenCalledWith({
      where: { id: 12 },
      data: { status: 'FULFILLED' },
    });
    expect(result.borrowRequest.status).toBe('APPROVED');
  });
});
