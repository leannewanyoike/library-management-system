import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewSort, ReviewsService } from './reviews.service';

type AuthenticatedRequest = Request & { user: AuthUser };

// Public list + logged-in create, nested under the book they belong to.
@Controller('books/:bookId/reviews')
export class BookReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  // GET /books/1/reviews?page=1&limit=10&sort=highest
  @Get()
  findAll(
    @Param('bookId', ParseIntPipe) bookId: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page = 1,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit = 10,
    @Query(
      'sort',
      new DefaultValuePipe('newest'),
      new ParseEnumPipe(ReviewSort),
    )
    sort: ReviewSort = ReviewSort.newest,
  ) {
    return this.reviewsService.findByBook(bookId, { page, limit, sort });
  }

  // POST /books/1/reviews { "rating": 5, "comment": "..." }
  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() req: AuthenticatedRequest,
    @Param('bookId', ParseIntPipe) bookId: number,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(req.user.userId, bookId, dto);
  }
}
