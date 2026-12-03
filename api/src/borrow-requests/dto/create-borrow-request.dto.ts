import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

// POST /borrow-requests  { "bookId": 5, "note": "Can I collect it on Friday?" }
// The title and author are copied from the catalog by the server, not sent by the client.
export class CreateBorrowRequestDto {
  @IsInt()
  @Min(1)
  bookId: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
