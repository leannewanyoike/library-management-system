import { Controller, Get } from '@nestjs/common';
import { BookingsService } from './bookings.service';

// Public list of study spaces, for the booking form's dropdown
@Controller('spaces')
export class SpacesController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findAll() {
    return this.bookingsService.findSpaces();
  }
}
