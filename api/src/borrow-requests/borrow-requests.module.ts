import { Module } from '@nestjs/common';
import { AdminBorrowRequestsController } from './admin-borrow-requests.controller';
import { BorrowRequestsController } from './borrow-requests.controller';
import { BorrowRequestsService } from './borrow-requests.service';

@Module({
  // BorrowRequestsController: patron routes + librarian PATCH /borrow-requests/:id
  // AdminBorrowRequestsController: librarian dashboard at /admin/borrow-requests
  controllers: [BorrowRequestsController, AdminBorrowRequestsController],
  providers: [BorrowRequestsService],
})
export class BorrowRequestsModule {}
