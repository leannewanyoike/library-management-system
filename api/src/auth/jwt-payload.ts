import type { Role } from '../generated/prisma/client';

// What we put inside the token when it's signed at login
export interface JwtPayload {
  sub: number; // user id
  role: Role;
}

// What JwtStrategy.validate() returns; Passport attaches it as req.user
export interface AuthUser {
  userId: number;
  role: Role;
}
