import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { startOfLibraryDay } from './library-day';

const round1 = (value: number) => Number(value.toFixed(1));

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * One request for the librarian dashboard: catalog size, membership,
   * circulation health, money owed and the most requested books.
   */
  async getStats(now = new Date()) {
    const today = startOfLibraryDay(now);

    const [
      books,
      genres,
      copies,
      reviews,
      ratings,
      users,
      patrons,
      librarians,
      activeLoans,
      overdue,
      pendingRequests,
      approvedPickups,
      fines,
      bookingsToday,
      upcomingBookings,
      topGroups,
    ] = await Promise.all([
      this.prisma.book.count(),
      this.prisma.genre.count(),
      this.prisma.book.aggregate({ _sum: { totalCopies: true } }),
      this.prisma.review.count(),
      this.prisma.review.aggregate({ _avg: { rating: true } }),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: 'PATRON' } }),
      this.prisma.user.count({ where: { role: 'LIBRARIAN' } }),
      this.prisma.borrowRequest.count({
        where: { status: { in: ['BORROWED', 'OVERDUE'] } },
      }),
      // Include BORROWED rows whose due date has passed even if the status
      // hasn't been refreshed yet, so the dashboard never under-reports.
      this.prisma.borrowRequest.count({
        where: {
          OR: [
            { status: 'OVERDUE' },
            { status: 'BORROWED', dueDate: { lt: now } },
          ],
        },
      }),
      this.prisma.borrowRequest.count({ where: { status: 'REQUESTED' } }),
      this.prisma.borrowRequest.count({ where: { status: 'APPROVED' } }),
      this.prisma.borrowRequest.aggregate({
        _sum: { fineAmount: true },
        where: { fineAmount: { gt: 0 } },
      }),
      this.prisma.booking.count({
        where: { date: today, status: 'CONFIRMED' },
      }),
      this.prisma.booking.count({
        where: { date: { gte: today }, status: 'CONFIRMED' },
      }),
      this.prisma.borrowRequest.groupBy({
        by: ['bookId'],
        where: { bookId: { not: null }, status: { not: 'CANCELLED' } },
        _count: { _all: true },
        orderBy: { _count: { bookId: 'desc' } },
        take: 5,
      }),
    ]);

    const topIds = topGroups
      .map((group) => group.bookId)
      .filter((id): id is number => id !== null);
    const topBooks = await this.prisma.book.findMany({
      where: { id: { in: topIds } },
      select: { id: true, title: true, author: true },
    });
    const byId = new Map(topBooks.map((book) => [book.id, book]));

    return {
      generatedAt: now,
      catalog: {
        books,
        genres,
        totalCopies: copies._sum.totalCopies ?? 0,
        reviews,
        averageRating: ratings._avg.rating ? round1(ratings._avg.rating) : null,
      },
      users: { total: users, patrons, librarians },
      circulation: {
        activeLoans,
        overdue,
        pendingRequests,
        approvedPickups,
      },
      fines: {
        totalCharged: Number((fines._sum.fineAmount ?? 0).toFixed(2)),
      },
      bookings: { today: bookingsToday, upcoming: upcomingBookings },
      topBooks: topGroups.map((group) => {
        const book = group.bookId ? byId.get(group.bookId) : undefined;
        return {
          bookId: group.bookId,
          title: book?.title ?? 'Removed from catalog',
          author: book?.author ?? null,
          borrowCount: group._count._all,
        };
      }),
    };
  }
}
