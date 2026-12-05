import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

/**
 * Librarian dashboard routes for borrow requests.
 *
 * No new security code: the same JwtAuthGuard (valid token -> req.user) and
 * RolesGuard (req.user.role must match @Roles) from Week 2, applied once to the
 * whole controller. A patron gets 403, a request without a token gets 401.
 */
@Controller('admin/borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminBorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  // GET /admin/borrow-requests?status=REQUESTED
  @Get()
  findAll(
    @Query('status', new ParseEnumPipe(BorrowStatus, { optional: true }))
    status?: BorrowStatus,
  ) {
    return this.borrowRequestsService.findAll(status);
  }

  // POST /admin/borrow-requests/sync-overdue
  // Marks every BORROWED request past its due date as OVERDUE. Safe to repeat.
  @Post('sync-overdue')
  @HttpCode(HttpStatus.OK)
  syncOverdue() {
    return this.borrowRequestsService.markOverdue();
  }

  // PATCH /admin/borrow-requests/:id  { "status": "RETURNED" }
  // Marking a late book RETURNED makes the service calculate fineAmount.
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto);
  }
}
