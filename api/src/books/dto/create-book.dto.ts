import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  author: string;

  @IsString()
  @Matches(/^(\d{9}[\dX]|\d{13})$/, {
    message: 'isbn must be a 10- or 13-digit ISBN without dashes',
  })
  isbn: string;

  @IsInt()
  @Min(1)
  totalCopies: number;

  @IsInt()
  @Min(1)
  genreId: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(new Date().getFullYear())
  publishedYear?: number;
}
