import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BookingStatus } from '../generated/prisma/client';
import { isRealDate } from './booking-rules';
import { BookingsService } from './bookings.service';

/**
 * Librarian dashboard routes for study space bookings.
 * Protected by the same JwtAuthGuard + RolesGuard from Week 2 (LIBRARIAN only).
 */
@Controller('admin/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminBookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // GET /admin/bookings?date=2026-12-03&status=CONFIRMED
  @Get()
  findAll(
    @Query('date') date?: string,
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true }))
    status?: BookingStatus,
  ) {
    if (date && !isRealDate(date))
      throw new BadRequestException('date must be YYYY-MM-DD');
    return this.bookingsService.findAll({ date, status });
  }

  // PATCH /admin/bookings/:id/cancel
  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.cancel(id);
  }
}
