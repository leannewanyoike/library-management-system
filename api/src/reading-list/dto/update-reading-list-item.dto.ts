import { IsEnum } from 'class-validator';
import { ReadingStatus } from '../../generated/prisma/client';

export class UpdateReadingListItemDto {
  @IsEnum(ReadingStatus)
  status: ReadingStatus;
}
