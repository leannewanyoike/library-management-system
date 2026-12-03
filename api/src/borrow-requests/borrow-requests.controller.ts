import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';

type AuthenticatedRequest = Request & { user: AuthUser };

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard) // every route needs a logged-in user
export class BorrowRequestsController {
  constructor(private readonly borrowRequestsService: BorrowRequestsService) {}

  // Patron: request a book (the React client sends this from the reading list)
  @Post()
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.create(req.user.userId, dto);
  }

  // Patron: my requests and their status, due dates and fines
  @Get('mine')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.borrowRequestsService.findMine(req.user.userId);
  }

  // Patron: cancel my own request before pickup
  @Patch(':id/cancel')
  cancel(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.borrowRequestsService.cancelOwn(req.user.userId, id);
  }

  // Librarian only: approve, reject (CANCELLED), mark borrowed / overdue / returned.
  // Returning a book late calculates fineAmount on the server.
  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles('LIBRARIAN')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto);
  }
}
