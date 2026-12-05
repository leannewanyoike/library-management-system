import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type Role } from '@prisma/client';
import { isPrismaError } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { canModifyReview } from './review-rules';

const MAX_LIMIT = 50;

export enum ReviewSort {
  newest = 'newest',
  oldest = 'oldest',
  highest = 'highest',
  lowest = 'lowest',
}

const withUser = {
  user: { select: { id: true, name: true } },
} satisfies Prisma.ReviewInclude;

const withBook = {
  book: {
    select: {
      id: true,
      title: true,
      author: true,
      genre: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.ReviewInclude;

// Newest first by default, with id as a tie-breaker so pagination is stable.
function orderByFor(sort: ReviewSort): Prisma.ReviewOrderByWithRelationInput[] {
  switch (sort) {
    case ReviewSort.oldest:
      return [{ createdAt: 'asc' }, { id: 'asc' }];
    case ReviewSort.highest:
      return [{ rating: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }];
    case ReviewSort.lowest:
      return [{ rating: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }];
    case ReviewSort.newest:
    default:
      return [{ createdAt: 'desc' }, { id: 'desc' }];
  }
}

const normalizeComment = (comment?: string) => {
  const trimmed = comment?.trim();
  return trimmed ? trimmed : null;
};

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Public reviews for one book, plus the summary the catalog UI needs:
   * average rating, total count and how many reviews gave each star rating.
   */
  async findByBook(
    bookId: number,
    options: { page: number; limit: number; sort: ReviewSort },
  ) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true, title: true },
    });
    if (!book) throw new NotFoundException(`Book ${bookId} not found`);

    const take = Math.min(Math.max(options.limit, 1), MAX_LIMIT);
    const page = Math.max(options.page, 1);
    const skip = (page - 1) * take;

    const [data, groups] = await this.prisma.$transaction([
      this.prisma.review.findMany({
        where: { bookId },
        include: withUser,
        orderBy: orderByFor(options.sort),
        skip,
        take,
      }),
      this.prisma.review.groupBy({
        by: ['rating'],
        where: { bookId },
        _count: { _all: true },
      }),
    ]);

    const count = groups.reduce((sum, group) => sum + group._count._all, 0);
    const ratingTotal = groups.reduce(
      (sum, group) => sum + group.rating * group._count._all,
      0,
    );
    const distribution: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    for (const group of groups) distribution[group.rating] = group._count._all;

    return {
      book,
      data,
      meta: {
        total: count,
        page,
        limit: take,
        totalPages: Math.ceil(count / take),
      },
      summary: {
        average: count ? Number((ratingTotal / count).toFixed(1)) : null,
        count,
        distribution,
      },
    };
  }

  /** Add the logged-in user's review. A user gets one review per book. */
  async create(userId: number, bookId: number, dto: CreateReviewDto) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });
    if (!book) throw new NotFoundException(`Book ${bookId} not found`);

    try {
      return await this.prisma.review.create({
        data: {
          userId,
          bookId,
          rating: dto.rating,
          comment: normalizeComment(dto.comment),
        },
        include: withUser,
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException('You have already reviewed this book');
      }
      if (isPrismaError(error, 'P2003')) {
        throw new NotFoundException(`Book ${bookId} not found`);
      }
      throw error;
    }
  }

  /** The logged-in user's own reviews, newest first. */
  findMine(userId: number) {
    return this.prisma.review.findMany({
      where: { userId },
      include: withBook,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  /** Edit a review. Only its author or a librarian may do this. */
  async update(
    actor: { userId: number; role: Role },
    id: number,
    dto: UpdateReviewDto,
  ) {
    if (dto.rating === undefined && dto.comment === undefined) {
      throw new BadRequestException('Provide a rating or a comment to update');
    }

    const review = await this.prisma.review.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!review) throw new NotFoundException(`Review ${id} not found`);
    if (!canModifyReview(actor, review)) {
      throw new ForbiddenException('You can only edit your own review');
    }

    const data: Prisma.ReviewUpdateInput = {};
    if (dto.rating !== undefined) data.rating = dto.rating;
    if (dto.comment !== undefined) data.comment = normalizeComment(dto.comment);

    try {
      return await this.prisma.review.update({
        where: { id },
        data,
        include: withUser,
      });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Review ${id} not found`);
      }
      throw error;
    }
  }

  /** Delete a review. Only its author or a librarian may do this. */
  async remove(actor: { userId: number; role: Role }, id: number) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!review) throw new NotFoundException(`Review ${id} not found`);
    if (!canModifyReview(actor, review)) {
      throw new ForbiddenException('You can only delete your own review');
    }

    try {
      await this.prisma.review.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Review ${id} not found`);
      }
      throw error;
    }
  }
}
