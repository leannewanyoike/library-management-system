import {
  Controller,
  Get,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { WaitlistService } from './waitlist.service';

/**
 * Librarian dashboard routes for waitlists.
 * Protected by the same JwtAuthGuard + RolesGuard used by the other admin pages.
 */
@Controller('admin/waitlist')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminWaitlistController {
  constructor(private readonly waitlistService: WaitlistService) {}

  // GET /admin/waitlist?bookId=3
  // Omit bookId to see every active queue, grouped by book.
  @Get()
  findQueue(
    @Query('bookId', new ParseIntPipe({ optional: true })) bookId?: number,
  ) {
    return this.waitlistService.findQueue(bookId);
  }
}
