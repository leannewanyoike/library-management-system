import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPrismaError } from '../common/prisma-errors';
import { ReadingStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddReadingListItemDto } from './dto/add-reading-list-item.dto';

// Each item comes back with the book (and its genre) so the client can render it directly
const withBook = {
  book: {
    select: {
      id: true,
      title: true,
      author: true,
      isbn: true,
      genre: { select: { id: true, name: true } },
    },
  },
} as const;

@Injectable()
export class ReadingListService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: number) {
    return this.prisma.readingListItem.findMany({
      where: { userId },
      include: withBook,
      orderBy: { addedAt: 'asc' },
    });
  }

  // Adding a book that's already on the list is not an error: it just updates the status
  async add(userId: number, { bookId, status }: AddReadingListItemDto) {
    try {
      return await this.prisma.readingListItem.upsert({
        where: { userId_bookId: { userId, bookId } },
        create: { userId, bookId, status },
        update: status ? { status } : {},
        include: withBook,
      });
    } catch (error) {
      if (isPrismaError(error, 'P2003')) {
        throw new BadRequestException(`Book ${bookId} does not exist`);
      }
      throw error;
    }
  }

  async updateStatus(userId: number, bookId: number, status: ReadingStatus) {
    try {
      return await this.prisma.readingListItem.update({
        where: { userId_bookId: { userId, bookId } },
        data: { status },
        include: withBook,
      });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(
          `Book ${bookId} is not on your reading list`,
        );
      }
      throw error;
    }
  }

  async remove(userId: number, bookId: number) {
    // deleteMany doesn't throw when nothing matches, so removing twice is harmless
    await this.prisma.readingListItem.deleteMany({ where: { userId, bookId } });
  }

  async clear(userId: number) {
    await this.prisma.readingListItem.deleteMany({ where: { userId } });
  }

  /**
   * Merge a guest's reading list (from the browser's localStorage) into the account.
   * Books already on the account keep their saved status; new ones are added.
   * Books that no longer exist in the catalog are skipped instead of failing the whole merge.
   */
  async merge(userId: number, items: AddReadingListItemDto[]) {
    const wantedIds = [...new Set(items.map((i) => i.bookId))];
    const existingBooks = await this.prisma.book.findMany({
      where: { id: { in: wantedIds } },
      select: { id: true },
    });
    const validIds = new Set(existingBooks.map((b) => b.id));

    const toAdd = items
      .filter((i) => validIds.has(i.bookId))
      .map((i) => ({
        userId,
        bookId: i.bookId,
        status: i.status ?? ReadingStatus.WANT_TO_READ,
      }));

    if (toAdd.length > 0) {
      // skipDuplicates: rows already in the list (same userId + bookId) are left as they are
      await this.prisma.readingListItem.createMany({
        data: toAdd,
        skipDuplicates: true,
      });
    }
    return this.findAll(userId);
  }
}
