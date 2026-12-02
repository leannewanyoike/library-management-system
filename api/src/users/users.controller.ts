import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { UsersService } from './users.service';

// After JwtAuthGuard runs, Passport puts JwtStrategy.validate()'s result on req.user
type AuthenticatedRequest = Request & { user: AuthUser };

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() req: AuthenticatedRequest) {
    return this.usersService.findProfile(req.user.userId);
  }
}
