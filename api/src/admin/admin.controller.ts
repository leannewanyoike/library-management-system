import {
  BadRequestException,
  Body,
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
import { isRealDate } from '../bookings/booking-rules';
import { BookingsService } from '../bookings/bookings.service';
import { BorrowRequestsService } from '../borrow-requests/borrow-requests.service';
import { UpdateBorrowRequestDto } from '../borrow-requests/dto/update-borrow-request.dto';
import { BookingStatus, BorrowStatus } from '../generated/prisma/client';

// The librarian dashboard. No new security code: the same two guards from Week 2,
// applied once to the whole controller.
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminController {
  constructor(
    private readonly borrowRequests: BorrowRequestsService,
    private readonly bookings: BookingsService,
  ) {}

  // GET /admin/borrow-requests?status=REQUESTED
  @Get('borrow-requests')
  listBorrowRequests(
    @Query('status', new ParseEnumPipe(BorrowStatus, { optional: true }))
    status?: BorrowStatus,
  ) {
    return this.borrowRequests.findAll(status);
  }

  // PATCH /admin/borrow-requests/:id  { "status": "RETURNED" }
  @Patch('borrow-requests/:id')
  updateBorrowRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequests.updateStatus(id, dto);
  }

  // GET /admin/bookings?date=2026-12-03&status=CONFIRMED
  @Get('bookings')
  listBookings(
    @Query('date') date?: string,
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true }))
    status?: BookingStatus,
  ) {
    if (date && !isRealDate(date))
      throw new BadRequestException('date must be YYYY-MM-DD');
    return this.bookings.findAll({ date, status });
  }

  // PATCH /admin/bookings/:id/cancel
  @Patch('bookings/:id/cancel')
  cancelBooking(@Param('id', ParseIntPipe) id: number) {
    return this.bookings.cancel(id);
  }
}
