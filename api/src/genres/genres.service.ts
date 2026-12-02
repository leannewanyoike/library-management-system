import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPrismaError } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.genre.findMany({
      include: { _count: { select: { books: true } } },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const genre = await this.prisma.genre.findUnique({
      where: { id },
      include: { books: { orderBy: { title: 'asc' } } },
    });
    if (!genre) throw new NotFoundException(`Genre ${id} not found`);
    return genre;
  }

  async create(dto: CreateGenreDto) {
    try {
      return await this.prisma.genre.create({ data: dto });
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(`Genre "${dto.name}" already exists`);
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateGenreDto) {
    try {
      return await this.prisma.genre.update({ where: { id }, data: dto });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Genre ${id} not found`);
      }
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(`Genre "${dto.name}" already exists`);
      }
      throw error;
    }
  }

  async remove(id: number) {
    try {
      await this.prisma.genre.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Genre ${id} not found`);
      }
      // The Book -> Genre relation is Restrict: a genre with books can't be deleted.
      if (isPrismaError(error, 'P2003')) {
        throw new ConflictException(
          `Genre ${id} still has books. Move or delete them first.`,
        );
      }
      throw error;
    }
  }
}
