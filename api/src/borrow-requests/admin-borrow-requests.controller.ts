import {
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
import { BorrowStatus } from '../generated/prisma/client';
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
