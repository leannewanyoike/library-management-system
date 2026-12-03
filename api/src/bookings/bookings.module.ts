import { Module } from '@nestjs/common';
import { AdminBookingsController } from './admin-bookings.controller';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { SpacesController } from './spaces.controller';

@Module({
  // AdminBookingsController: librarian dashboard at /admin/bookings
  controllers: [BookingsController, SpacesController, AdminBookingsController],
  providers: [BookingsService],
})
export class BookingsModule {}
