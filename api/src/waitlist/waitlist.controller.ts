import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { CreateWaitlistEntryDto } from './dto/create-waitlist-entry.dto';
import { WaitlistService } from './waitlist.service';

type AuthenticatedRequest = Request & { user: AuthUser };

// Every route works on the logged-in patron's own waitlist entries.
@Controller('waitlist')
@UseGuards(JwtAuthGuard)
export class WaitlistController {
  constructor(private readonly waitlistService: WaitlistService) {}

  // POST /waitlist  { "bookId": 3 }
  @Post()
  join(@Req() req: AuthenticatedRequest, @Body() dto: CreateWaitlistEntryDto) {
    return this.waitlistService.join(req.user.userId, dto);
  }

  // GET /waitlist/mine
  @Get('mine')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.waitlistService.findMine(req.user.userId);
  }

  // DELETE /waitlist/:id -- leave the queue
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  leave(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.waitlistService.leave(req.user.userId, id);
  }

  // POST /waitlist/:id/accept -- creates a normal borrow request
  @Post(':id/accept')
  accept(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.waitlistService.accept(req.user.userId, id);
  }

  // POST /waitlist/:id/decline -- pass the copy to the next patron
  @Post(':id/decline')
  @HttpCode(HttpStatus.OK)
  decline(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.waitlistService.decline(req.user.userId, id);
  }
}
