import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { ReadingStatus } from '../../generated/prisma/client';

export class AddReadingListItemDto {
  @IsInt()
  @Min(1)
  bookId: number;

  @IsOptional()
  @IsEnum(ReadingStatus)
  status?: ReadingStatus;
}
