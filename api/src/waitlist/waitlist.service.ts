import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  ACTIVE_STATUSES,
  COPY_IN_USE_STATUSES,
} from '../borrow-requests/borrow-status';
import { isPrismaError } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWaitlistEntryDto } from './dto/create-waitlist-entry.dto';
import {
  ACTIVE_WAITLIST_STATUSES,
  availableCopiesForWaitlist,
  canAcceptOffer,
  joinWaitlistError,
  offerExpiresAt as nextOfferExpiry,
  queuePosition,
} from './waitlist-rules';

type Tx = Prisma.TransactionClient;

const bookSummary = {
  select: { id: true, title: true, author: true },
} satisfies Prisma.BookDefaultArgs;

const queueEntryInclude = {
  user: { select: { id: true, name: true, email: true } },
  book: bookSummary,
} satisfies Prisma.WaitlistEntryInclude;

const mineInclude = {
  book: bookSummary,
} satisfies Prisma.WaitlistEntryInclude;

@Injectable()
export class WaitlistService {
  constructor(private readonly prisma: PrismaService) {}

  /** R1-R4: join the queue when no copy is free. */
  async join(userId: number, dto: CreateWaitlistEntryDto, now = new Date()) {
    return this.runSerializable(async (tx) => {
      const book = await tx.book.findUnique({
        where: { id: dto.bookId },
        select: { id: true, totalCopies: true },
      });
      if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

      await this.expireOffersForBook(tx, book.id, now);

      const [openRequest, activeEntry, copiesInUse, offeredCopies] =
        await Promise.all([
          tx.borrowRequest.findFirst({
            where: {
              userId,
              bookId: book.id,
              status: { in: ACTIVE_STATUSES },
            },
            select: { id: true },
          }),
          tx.waitlistEntry.findFirst({
            where: {
              userId,
              bookId: book.id,
              status: { in: ACTIVE_WAITLIST_STATUSES },
            },
            select: { id: true },
          }),
          tx.borrowRequest.count({
            where: {
              bookId: book.id,
              status: { in: COPY_IN_USE_STATUSES },
            },
          }),
          tx.waitlistEntry.count({
            where: { bookId: book.id, status: 'OFFERED' },
          }),
        ]);

      const error = joinWaitlistError({
        totalCopies: book.totalCopies,
        copiesInUse,
        offeredCopies,
        hasOpenBorrowRequest: !!openRequest,
        hasActiveEntry: !!activeEntry,
      });
      if (error) throw new ConflictException(error);

      const entry = await tx.waitlistEntry.create({
        data: { userId, bookId: book.id },
      });
      return { ...entry, position: await this.positionFor(tx, entry) };
    });
  }

  /** The patron's own waitlist entries, newest first, with their live position. */
  async findMine(userId: number, now = new Date()) {
    return this.runSerializable(async (tx) => {
      await this.expireAllOffers(tx, now);

      const entries = await tx.waitlistEntry.findMany({
        where: { userId },
        include: mineInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });

      const withPositions = [];
      for (const entry of entries) {
        withPositions.push({
          ...entry,
          position:
            entry.status === 'WAITING'
              ? await this.positionFor(tx, entry)
              : undefined,
        });
      }
      return withPositions;
    });
  }

  /** R8: leaving while WAITING just cancels; leaving while OFFERED passes the copy on. */
  async leave(userId: number, id: number, now = new Date()) {
    await this.runSerializable(async (tx) => {
      const existing = await tx.waitlistEntry.findUnique({ where: { id } });
      if (!existing)
        throw new NotFoundException(`Waitlist entry ${id} not found`);
      if (existing.userId !== userId) {
        throw new ForbiddenException(
          'This waitlist entry belongs to someone else',
        );
      }

      await this.expireOffersForBook(tx, existing.bookId, now);
      const entry = await tx.waitlistEntry.findUniqueOrThrow({ where: { id } });

      if (entry.status === 'WAITING') {
        await tx.waitlistEntry.update({
          where: { id },
          data: { status: 'CANCELLED' },
        });
        return;
      }
      if (entry.status === 'OFFERED') {
        await tx.waitlistEntry.update({
          where: { id },
          data: { status: 'CANCELLED' },
        });
        await this.offerOne(tx, entry.bookId, now);
        return;
      }
      throw new ConflictException(
        `A ${entry.status.toLowerCase()} waitlist entry can't be cancelled`,
      );
    });
  }

  /** R7: accepting a live offer creates an APPROVED borrow request that holds the copy for pickup. */
  async accept(userId: number, id: number, now = new Date()) {
    return this.runSerializable(async (tx) => {
      const found = await tx.waitlistEntry.findUnique({
        where: { id },
        include: { book: true },
      });
      if (!found) throw new NotFoundException(`Waitlist entry ${id} not found`);
      if (found.userId !== userId) {
        throw new ForbiddenException(
          'This waitlist entry belongs to someone else',
        );
      }

      // R9: an expired offer is released before the patron can accept it.
      await this.expireOffersForBook(tx, found.bookId, now);
      const entry = await tx.waitlistEntry.findUnique({
        where: { id },
        include: { book: true },
      });
      if (!entry) throw new NotFoundException(`Waitlist entry ${id} not found`);
      if (!canAcceptOffer(entry, now)) {
        throw new ConflictException(
          entry.status === 'EXPIRED'
            ? 'This offer has expired'
            : 'This waitlist entry has no active offer',
        );
      }

      const open = await tx.borrowRequest.findFirst({
        where: {
          userId,
          bookId: entry.bookId,
          status: { in: ACTIVE_STATUSES },
        },
        select: { id: true },
      });
      if (open) {
        throw new ConflictException(
          'You already have an open borrow request for this book',
        );
      }

      // APPROVED, not REQUESTED: a REQUESTED borrow request doesn't hold a copy,
      // so a patron who never queued could be approved first and take it.
      // APPROVED keeps the copy set aside for this patron until pickup.
      const borrowRequest = await tx.borrowRequest.create({
        data: {
          userId,
          bookId: entry.bookId,
          bookTitle: entry.book.title,
          bookAuthor: entry.book.author,
          status: 'APPROVED',
          note: 'From the waitlist',
        },
      });
      const updated = await tx.waitlistEntry.update({
        where: { id },
        data: { status: 'FULFILLED' },
      });
      return { entry: updated, borrowRequest };
    });
  }

  /** R8: declining a live offer passes the copy to the next WAITING patron. */
  async decline(userId: number, id: number, now = new Date()) {
    return this.runSerializable(async (tx) => {
      const found = await tx.waitlistEntry.findUnique({ where: { id } });
      if (!found) throw new NotFoundException(`Waitlist entry ${id} not found`);
      if (found.userId !== userId) {
        throw new ForbiddenException(
          'This waitlist entry belongs to someone else',
        );
      }

      await this.expireOffersForBook(tx, found.bookId, now);
      const entry = await tx.waitlistEntry.findUniqueOrThrow({ where: { id } });
      if (entry.status !== 'OFFERED') {
        throw new ConflictException('This waitlist entry has no active offer');
      }

      const updated = await tx.waitlistEntry.update({
        where: { id },
        data: { status: 'DECLINED' },
      });
      await this.offerOne(tx, entry.bookId, now);
      return updated;
    });
  }

  /**
   * Librarian queue for one book (or every book when bookId is omitted), in
   * first-come order, with each patron's name and email.
   */
  async findQueue(bookId?: number, now = new Date()) {
    return this.runSerializable(async (tx) => {
      if (bookId !== undefined) {
        const book = await tx.book.findUnique({
          where: { id: bookId },
          select: { id: true },
        });
        if (!book) throw new NotFoundException(`Book ${bookId} not found`);
        await this.expireOffersForBook(tx, bookId, now);
      } else {
        await this.expireAllOffers(tx, now);
      }

      const entries = await tx.waitlistEntry.findMany({
        where: {
          ...(bookId !== undefined && { bookId }),
          status: { in: ACTIVE_WAITLIST_STATUSES },
        },
        include: queueEntryInclude,
        orderBy: [{ bookId: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
      });

      let currentBookId: number | null = null;
      let waitingAhead = 0;
      return entries.map((entry) => {
        if (entry.bookId !== currentBookId) {
          currentBookId = entry.bookId;
          waitingAhead = 0;
        }
        const position =
          entry.status === 'WAITING'
            ? queuePosition(waitingAhead++)
            : undefined;
        return { ...entry, position };
      });
    });
  }

  /**
   * R5/R8/R9: called inside the same transaction that frees a copy (a RETURNED
   * request, or a cancelled APPROVED request). Expires stale offers first, then
   * offers the freed copy to the first WAITING patron.
   */
  async offerNext(tx: Tx, bookId: number, now = new Date()) {
    await this.expireOffersForBook(tx, bookId, now);
    return this.offerOne(tx, bookId, now);
  }

  /**
   * R5: at most one new offer per call. R6: borrow requests already in use plus
   * OFFERED entries must leave a copy free before anyone is offered one.
   */
  private async offerOne(tx: Tx, bookId: number, now: Date) {
    const book = await tx.book.findUnique({
      where: { id: bookId },
      select: { totalCopies: true },
    });
    if (!book) return null;

    const [copiesInUse, offeredCopies] = await Promise.all([
      tx.borrowRequest.count({
        where: { bookId, status: { in: COPY_IN_USE_STATUSES } },
      }),
      tx.waitlistEntry.count({ where: { bookId, status: 'OFFERED' } }),
    ]);
    if (
      availableCopiesForWaitlist(
        book.totalCopies,
        copiesInUse,
        offeredCopies,
      ) <= 0
    ) {
      return null;
    }

    const next = await tx.waitlistEntry.findFirst({
      where: { bookId, status: 'WAITING' },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    if (!next) return null;

    return tx.waitlistEntry.update({
      where: { id: next.id },
      data: {
        status: 'OFFERED',
        offeredAt: now,
        offerExpiresAt: nextOfferExpiry(now),
      },
    });
  }

  /** R9: expire every stale offer for this book, passing each copy on. */
  private async expireOffersForBook(tx: Tx, bookId: number, now: Date) {
    const expired = await tx.waitlistEntry.findMany({
      where: {
        bookId,
        status: 'OFFERED',
        offerExpiresAt: { lte: now },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    for (const entry of expired) {
      const result = await tx.waitlistEntry.updateMany({
        where: { id: entry.id, status: 'OFFERED' },
        data: { status: 'EXPIRED' },
      });
      if (result.count > 0) await this.offerOne(tx, bookId, now);
    }
    return expired.length;
  }

  /** R9 for reads that span more than one book (the patron's own list). */
  private async expireAllOffers(tx: Tx, now: Date) {
    const books = await tx.waitlistEntry.findMany({
      where: { status: 'OFFERED', offerExpiresAt: { lte: now } },
      select: { bookId: true },
      distinct: ['bookId'],
    });
    for (const { bookId } of books) {
      await this.expireOffersForBook(tx, bookId, now);
    }
  }

  /** R4: number of WAITING entries ahead, then +1. */
  private async positionFor(
    tx: Tx,
    entry: { id: number; bookId: number; createdAt: Date },
  ) {
    const ahead = await tx.waitlistEntry.count({
      where: {
        bookId: entry.bookId,
        status: 'WAITING',
        OR: [
          { createdAt: { lt: entry.createdAt } },
          { createdAt: entry.createdAt, id: { lt: entry.id } },
        ],
      },
    });
    return queuePosition(ahead);
  }

  /** R10: serializable so two patrons can't take the last place or the same copy. */
  private async runSerializable<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (isPrismaError(error, 'P2034')) {
        throw new ConflictException('Please try again');
      }
      throw error;
    }
  }
}
