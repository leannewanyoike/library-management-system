import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { BorrowRequest, BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  ACTIVE_STATUSES,
  ALLOWED_TRANSITIONS,
  canTransition,
  COPY_IN_USE_STATUSES,
} from './borrow-status';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { endOfLibraryDay } from './due-date';
import { calculateFine, DEFAULT_FINE_RATE_PER_DAY } from './fine-calculator';

const LOAN_DAYS = 14;

const fineRate = () => {
  const rate = Number(process.env.FINE_RATE_PER_DAY);
  return Number.isFinite(rate) && rate >= 0 ? rate : DEFAULT_FINE_RATE_PER_DAY;
};

const forAdmin = {
  user: { select: { id: true, name: true, email: true } },
  book: { select: { id: true, totalCopies: true } },
} satisfies Prisma.BorrowRequestInclude;

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  /** A patron asks to borrow a book (e.g. from their reading list) */
  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({
      where: { id: dto.bookId },
    });
    if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

    const existing = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: book.id, status: { in: ACTIVE_STATUSES } },
    });
    if (existing) {
      throw new ConflictException(
        `You already have an open request for "${book.title}" (${existing.status.toLowerCase()})`,
      );
    }

    const request = await this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        // Snapshot: if the catalog entry changes later, this record stays as it was
        bookTitle: book.title,
        bookAuthor: book.author,
        note: dto.note,
      },
    });
    return this.withLiveFine(request);
  }

  /** The logged-in patron's own requests, newest first */
  async findMine(userId: number) {
    const requests = await this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
    });
    return requests.map((r) => this.withLiveFine(r));
  }

  /** Librarian view: every request, optionally filtered by status */
  async findAll(status?: BorrowStatus) {
    const requests = await this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      include: forAdmin,
      orderBy: { requestDate: 'desc' },
    });
    return requests.map((r) => this.withLiveFine(r));
  }

  /** A patron cancels their own request before they've collected the book */
  async cancelOwn(userId: number, id: number) {
    const request = await this.prisma.borrowRequest.findFirst({
      where: { id, userId },
    });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);
    if (request.status !== 'REQUESTED' && request.status !== 'APPROVED') {
      throw new ConflictException(
        `A ${request.status.toLowerCase()} request can't be cancelled`,
      );
    }
    const updated = await this.prisma.borrowRequest.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
    return this.withLiveFine(updated);
  }

  /**
   * Librarian moves a request to its next status. The server fills in the dates and,
   * when the book comes back, calculates the fine from the stored due date.
   */
  async updateStatus(
    id: number,
    dto: UpdateBorrowRequestDto,
    now = new Date(),
  ) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { book: true },
    });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);

    const from = request.status;
    const to = dto.status;
    if (!canTransition(from, to)) {
      const allowed = ALLOWED_TRANSITIONS[from];
      throw new ConflictException(
        `Can't change a ${from} request to ${to}.` +
          (allowed.length
            ? ` Allowed next: ${allowed.join(', ')}.`
            : ' It is already closed.'),
      );
    }

    const data: Prisma.BorrowRequestUpdateInput = { status: to };
    if (dto.note !== undefined) data.note = dto.note;

    switch (to) {
      case 'APPROVED': {
        if (!request.book)
          throw new ConflictException('This book is no longer in the catalog');
        // Don't approve more requests than there are copies
        const inUse = await this.prisma.borrowRequest.count({
          where: {
            bookId: request.book.id,
            status: { in: COPY_IN_USE_STATUSES },
          },
        });
        if (inUse >= request.book.totalCopies) {
          const copies = request.book.totalCopies;
          throw new ConflictException(
            copies === 1
              ? `The only copy of "${request.bookTitle}" is already out or reserved`
              : `All ${copies} copies of "${request.bookTitle}" are already out or reserved`,
          );
        }
        break;
      }
      case 'BORROWED': {
        // Due by the end of the library day, 14 days from now (or on the date given)
        const dueDate = dto.dueDate
          ? /^\d{4}-\d{2}-\d{2}$/.test(dto.dueDate)
            ? endOfLibraryDay(now, { date: dto.dueDate })
            : new Date(dto.dueDate)
          : endOfLibraryDay(now, { daysFromNow: LOAN_DAYS });
        if (dueDate <= now)
          throw new BadRequestException('dueDate must be in the future');
        data.borrowedAt = now;
        data.dueDate = dueDate;
        break;
      }
      case 'OVERDUE': {
        if (!request.dueDate || request.dueDate >= now) {
          throw new BadRequestException(
            "This book isn't past its due date yet",
          );
        }
        break;
      }
      case 'RETURNED': {
        data.returnDate = now;
        // Calculated here, from the stored due date and the server's clock. Never from the client.
        data.fineAmount = request.dueDate
          ? calculateFine(request.dueDate, now, fineRate())
          : 0;
        break;
      }
    }

    const updated = await this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: forAdmin,
    });
    return this.withLiveFine(updated);
  }

  /**
   * Move every BORROWED request whose due date has passed to OVERDUE.
   * Idempotent: running it again updates nothing. Librarians can call it from
   * the dashboard, and it can also be wired to a scheduled job.
   */
  async markOverdue(now = new Date()) {
    const result = await this.prisma.borrowRequest.updateMany({
      where: { status: 'BORROWED', dueDate: { lt: now } },
      data: { status: 'OVERDUE' },
    });
    return { updated: result.count, checkedAt: now };
  }

  /**
   * Adds two read-only fields for the UI: whether a borrowed book is past due, and the
   * fine it has built up so far. The stored fineAmount is only set when it's returned.
   */
  private withLiveFine<T extends BorrowRequest>(request: T, now = new Date()) {
    const out = request.status === 'BORROWED' || request.status === 'OVERDUE';
    const isOverdue = out && !!request.dueDate && request.dueDate < now;
    return {
      ...request,
      isOverdue,
      accruedFine:
        isOverdue && request.dueDate
          ? calculateFine(request.dueDate, now, fineRate())
          : 0,
    };
  }
}
