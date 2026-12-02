import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

// Same rules as CreateBookDto, but every field is optional for PATCH.
export class UpdateBookDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  author?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(\d{9}[\dX]|\d{13})$/, {
    message: 'isbn must be a 10- or 13-digit ISBN without dashes',
  })
  isbn?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  totalCopies?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  genreId?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(new Date().getFullYear())
  publishedYear?: number;
}
