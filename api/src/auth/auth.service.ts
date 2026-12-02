import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { isPrismaError } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './jwt-payload';

const SALT_ROUNDS = 10;

// Fields that are safe to send back to the client (never the password hash)
export const publicUserFields = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const password = await bcrypt.hash(dto.password, SALT_ROUNDS);
    try {
      const user = await this.prisma.user.create({
        data: { email: dto.email.toLowerCase(), name: dto.name, password },
        select: publicUserFields,
      });
      return { accessToken: await this.signToken(user.id, user.role), user };
    } catch (error) {
      if (isPrismaError(error, 'P2002')) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    // Same message whether the email or the password is wrong,
    // so the API doesn't reveal which emails have accounts.
    const valid = user && (await bcrypt.compare(dto.password, user.password));
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const { password: _password, ...publicUser } = user;
    return {
      accessToken: await this.signToken(user.id, user.role),
      user: publicUser,
    };
  }

  private signToken(userId: number, role: JwtPayload['role']) {
    const payload: JwtPayload = { sub: userId, role };
    return this.jwt.signAsync(payload);
  }
}
