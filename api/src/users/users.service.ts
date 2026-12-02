import { Injectable, NotFoundException } from '@nestjs/common';
import { publicUserFields } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...publicUserFields, // never the password hash
        reviews: {
          select: {
            id: true,
            rating: true,
            comment: true,
            book: { select: { id: true, title: true } },
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User no longer exists');
    return user;
  }
}
