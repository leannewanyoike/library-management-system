import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

// PATCH /reviews/:id. At least one field must be sent; the service checks that.
// ValidateIf (rather than IsOptional) means an explicit null is rejected instead
// of reaching Prisma as a missing rating. Send "" to clear the comment.
export class UpdateReviewDto {
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(2000)
  comment?: string;
}
