import { IsInt, Min } from 'class-validator';

// POST /waitlist  { "bookId": 5 }
export class CreateWaitlistEntryDto {
  @IsInt()
  @Min(1)
  bookId: number;
}
