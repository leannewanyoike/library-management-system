import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPrismaError } from '../common/prisma-errors';
import { Prisma } from '@prisma/client';
import { ACTIVE_STATUSES } from '../borrow-requests/borrow-status';
import { PrismaService } from '../prisma/prisma.service';
import { summarizeAvailability } from './availability';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';

const MAX_LIMIT = 100;

export enum BookSort {
  title = 'title',
  author = 'author',
}

export enum SortOrder {
  asc = 'asc',
  desc = 'desc',
}

export interface FindBooksParams {
  genreId?: number;
  search?: string;
  page: number;
  limit: number;
  sort?: BookSort;
  order?: SortOrder;
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({
    genreId,
    search,
    page,
    limit,
    sort = BookSort.title,
    order = SortOrder.asc,
  }: FindBooksParams) {
    const term = search?.trim();

    // Build the WHERE clause only from the filters that were actually sent
    const where: Prisma.BookWhereInput = {
      ...(genreId && { genreId }),
      ...(term && {
        OR: [
          { title: { contains: term, mode: 'insensitive' } },
          { author: { contains: term, mode: 'insensitive' } },
        ],
      }),
    };

    // Pagination: page 1 = rows 0..limit-1, page 2 = rows limit..2*limit-1, ...
    const take = Math.min(Math.max(limit, 1), MAX_LIMIT);
    const currentPage = Math.max(page, 1);
    const skip = (currentPage - 1) * take;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        include: { genre: true },
        // Chosen sort first, then title and id so pages never overlap or skip rows
        orderBy: [{ [sort]: order }, { title: 'asc' }, { id: 'asc' }],
        skip,
        take,
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page: currentPage,
        limit: take,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: {
        genre: true,
        reviews: { include: { user: { select: { id: true, name: true } } } },
        borrowRequests: {
          where: { status: { in: ACTIVE_STATUSES } },
          select: { status: true, dueDate: true },
        },
        waitlist: {
          where: { status: { in: ['WAITING', 'OFFERED'] } },
          select: { status: true },
        },
      },
    });
    if (!book) throw new NotFoundException(`Book ${id} not found`);

    const { borrowRequests, waitlist, ...details } = book;
    const offeredCopies = waitlist.filter(
      (entry) => entry.status === 'OFFERED',
    ).length;
    const waitlistCount = waitlist.filter(
      (entry) => entry.status === 'WAITING',
    ).length;
    const { availableCopies } = summarizeAvailability(
      book.totalCopies,
      borrowRequests,
      offeredCopies,
    );

    // The two fields the book page needs to choose "Request" or "Join waitlist".
    return { ...details, availableCopies, waitlistCount };
  }

  /**
   * Public: how many copies of a book can be borrowed right now. Uses the same
   * statuses as the borrow-request service, so the catalog and the checkout
   * rules can never disagree about what counts as "in use".
   */
  async findAvailability(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        author: true,
        totalCopies: true,
        borrowRequests: {
          where: { status: { in: ACTIVE_STATUSES } },
          select: { status: true, dueDate: true },
        },
        waitlist: {
          where: { status: { in: ['WAITING', 'OFFERED'] } },
          select: { status: true },
        },
      },
    });
    if (!book) throw new NotFoundException(`Book ${id} not found`);

    const { borrowRequests, waitlist, totalCopies, ...details } = book;
    const offeredCopies = waitlist.filter(
      (entry) => entry.status === 'OFFERED',
    ).length;
    const waitlistCount = waitlist.filter(
      (entry) => entry.status === 'WAITING',
    ).length;

    return {
      ...details,
      ...summarizeAvailability(totalCopies, borrowRequests, offeredCopies),
      waitlistCount,
    };
  }

  async create(dto: CreateBookDto) {
    try {
      return await this.prisma.book.create({
        data: dto,
        include: { genre: true },
      });
    } catch (error) {
      this.handleWriteError(error, dto);
    }
  }

  async update(id: number, dto: UpdateBookDto) {
    try {
      return await this.prisma.book.update({
        where: { id },
        data: dto,
        include: { genre: true },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Book ${id} not found`);
      }
      this.handleWriteError(error, dto);
    }
  }

  async remove(id: number) {
    try {
      await this.prisma.book.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Book ${id} not found`);
      }
      throw error;
    }
  }

  private handleWriteError(
    error: unknown,
    dto: CreateBookDto | UpdateBookDto,
  ): never {
    if (isPrismaError(error, 'P2002')) {
      throw new ConflictException(
        `A book with ISBN ${dto.isbn} already exists`,
      );
    }
    if (isPrismaError(error, 'P2003')) {
      throw new BadRequestException(`Genre ${dto.genreId} does not exist`);
    }
    throw error;
  }
}
