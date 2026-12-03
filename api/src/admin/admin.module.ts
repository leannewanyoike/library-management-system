import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { BorrowRequestsModule } from '../borrow-requests/borrow-requests.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [BorrowRequestsModule, BookingsModule],
  controllers: [AdminController],
})
export class AdminModule {}
