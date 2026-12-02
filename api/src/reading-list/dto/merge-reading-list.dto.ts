import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateNested } from 'class-validator';
import { AddReadingListItemDto } from './add-reading-list-item.dto';

// POST /reading-list/merge  { "items": [{ "bookId": 3, "status": "READING" }, ...] }
export class MergeReadingListDto {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => AddReadingListItemDto) // turn each plain object into a DTO so it gets validated
  items: AddReadingListItemDto[];
}
