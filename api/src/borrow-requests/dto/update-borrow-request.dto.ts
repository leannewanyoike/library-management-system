import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { BorrowStatus } from '../../generated/prisma/client';

// PATCH /borrow-requests/:id  (librarians only)
// There is deliberately no fineAmount field: the server always calculates the fine.
export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  // Only used when marking a book BORROWED; defaults to 14 days from now
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}
