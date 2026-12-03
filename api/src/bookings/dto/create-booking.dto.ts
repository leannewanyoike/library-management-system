import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // "HH:MM", 24-hour

// POST /bookings { "spaceId": 1, "date": "2026-12-03", "startTime": "14:00", "endTime": "16:00" }
export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date: string;

  @Matches(TIME, { message: 'startTime must be in HH:MM format (24-hour)' })
  startTime: string;

  @Matches(TIME, { message: 'endTime must be in HH:MM format (24-hour)' })
  endTime: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  purpose?: string;
}
