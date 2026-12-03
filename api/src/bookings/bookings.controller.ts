import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { isRealDate } from './booking-rules';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // Public: which times are already taken for a space on a day (?spaceId=1&date=2026-12-03)
  @Get('availability')
  availability(
    @Query('spaceId', ParseIntPipe) spaceId: number,
    @Query('date') date: string,
  ) {
    if (!date || !isRealDate(date))
      throw new BadRequestException('date must be YYYY-MM-DD');
    return this.bookingsService.findTakenSlots(spaceId, date);
  }

  // Logged-in patron: book a space. Refused with 409 if it overlaps a confirmed booking.
  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(req.user.userId, dto);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: AuthenticatedRequest) {
    return this.bookingsService.findMine(req.user.userId);
  }

  @Patch(':id/cancel')
  @UseGuards(JwtAuthGuard)
  cancel(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.bookingsService.cancelOwn(req.user.userId, id);
  }
}
