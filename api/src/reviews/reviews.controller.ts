import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsService } from './reviews.service';

type AuthenticatedRequest = Request & { user: AuthUser };

// Routes that act on a review by its own id. Every route needs a logged-in user;
// the service decides whether that user is the author (or a librarian).
@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // GET /reviews/mine
  @Get('mine')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.reviewsService.findMine(req.user.userId);
  }

  // PATCH /reviews/1 { "rating": 4, "comment": "..." }
  @Patch(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(req.user, id, dto);
  }

  // DELETE /reviews/1
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.reviewsService.remove(req.user, id);
  }
}
