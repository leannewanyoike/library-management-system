import { Module } from '@nestjs/common';
import { BookReviewsController } from './book-reviews.controller';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

@Module({
  controllers: [BookReviewsController, ReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
