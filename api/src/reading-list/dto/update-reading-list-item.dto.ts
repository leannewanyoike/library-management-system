import { IsEnum } from 'class-validator';
import { ReadingStatus } from '@prisma/client';

export class UpdateReadingListItemDto {
  @IsEnum(ReadingStatus)
  status: ReadingStatus;
}
