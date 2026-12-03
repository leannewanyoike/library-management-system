import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPrismaError } from '../common/prisma-errors';
import { type BookingStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { validateBookingSlot } from './booking-rules';
import { CreateBookingDto } from './dto/create-booking.dto';

// A @db.Date column is stored as midnight UTC
const toDbDate = (date: string) => new Date(`${date}T00:00:00.000Z`);

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({
      where: { isActive: true },
      orderBy: { id: 'asc' },
    });
  }

  /** Confirmed time slots for one space on one day (no personal details) */
  findTakenSlots(spaceId: number, date: string) {
    return this.prisma.booking.findMany({
      where: { spaceId, date: toDbDate(date), status: 'CONFIRMED' },
      select: { startTime: true, endTime: true },
      orderBy: { startTime: 'asc' },
    });
  }

  async create(userId: number, dto: CreateBookingDto, now = new Date()) {
    const ruleError = validateBookingSlot(dto, now);
    if (ruleError) throw new BadRequestException(ruleError);

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space || !space.isActive)
      throw new NotFoundException(`Space ${dto.spaceId} not found`);

    try {
      // Check and insert inside one SERIALIZABLE transaction, so two people pressing
      // "Book" for the same slot at the same moment can't both succeed.
      return await this.prisma.$transaction(
        async (tx) => {
          // Two time ranges overlap when the existing one starts before the new one ends
          // AND ends after the new one starts. This also catches partial overlaps.
          const conflict = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              date: toDbDate(dto.date),
              status: 'CONFIRMED',
              startTime: { lt: dto.endTime },
              endTime: { gt: dto.startTime },
            },
          });

          if (conflict) {
            throw new ConflictException(
              `${space.name} is already booked from ${conflict.startTime} to ${conflict.endTime} on that day`,
            );
          }

          return tx.booking.create({
            data: {
              userId,
              spaceId: dto.spaceId,
              date: toDbDate(dto.date),
              startTime: dto.startTime,
              endTime: dto.endTime,
              purpose: dto.purpose,
            },
            include: { space: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      // P2034: Postgres stopped one of two simultaneous transactions to keep them consistent
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Someone else just booked this space. Please pick another time.',
        );
      }
      throw error;
    }
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    });
  }

  /** Librarian view, optionally filtered by day and status */
  findAll(filters: { date?: string; status?: BookingStatus }) {
    return this.prisma.booking.findMany({
      where: {
        ...(filters.date && { date: toDbDate(filters.date) }),
        ...(filters.status && { status: filters.status }),
      },
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async cancelOwn(userId: number, id: number) {
    const booking = await this.prisma.booking.findFirst({
      where: { id, userId },
    });
    if (!booking) throw new NotFoundException(`Booking ${id} not found`);
    return this.cancel(id);
  }

  async cancel(id: number) {
    try {
      return await this.prisma.booking.update({
        where: { id },
        data: { status: 'CANCELLED' },
        include: { space: true },
      });
    } catch (error) {
      if (isPrismaError(error, 'P2025'))
        throw new NotFoundException(`Booking ${id} not found`);
      throw error;
    }
  }
}
