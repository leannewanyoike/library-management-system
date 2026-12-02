import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/jwt-payload';
import { AddReadingListItemDto } from './dto/add-reading-list-item.dto';
import { MergeReadingListDto } from './dto/merge-reading-list.dto';
import { UpdateReadingListItemDto } from './dto/update-reading-list-item.dto';
import { ReadingListService } from './reading-list.service';

type AuthenticatedRequest = Request & { user: AuthUser };

// Every route works on the logged-in user's own list (the user id comes from the JWT)
@Controller('reading-list')
@UseGuards(JwtAuthGuard)
export class ReadingListController {
  constructor(private readonly readingListService: ReadingListService) {}

  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    return this.readingListService.findAll(req.user.userId);
  }

  @Post()
  add(@Req() req: AuthenticatedRequest, @Body() dto: AddReadingListItemDto) {
    return this.readingListService.add(req.user.userId, dto);
  }

  @Post('merge')
  @HttpCode(HttpStatus.OK)
  merge(@Req() req: AuthenticatedRequest, @Body() dto: MergeReadingListDto) {
    return this.readingListService.merge(req.user.userId, dto.items);
  }

  @Patch(':bookId')
  updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('bookId', ParseIntPipe) bookId: number,
    @Body() dto: UpdateReadingListItemDto,
  ) {
    return this.readingListService.updateStatus(
      req.user.userId,
      bookId,
      dto.status,
    );
  }

  @Delete(':bookId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('bookId', ParseIntPipe) bookId: number,
  ) {
    return this.readingListService.remove(req.user.userId, bookId);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  clear(@Req() req: AuthenticatedRequest) {
    return this.readingListService.clear(req.user.userId);
  }
}
