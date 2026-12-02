import { SetMetadata } from '@nestjs/common';
import type { Role } from '../generated/prisma/client';

export const ROLES_KEY = 'roles';

// Attaches metadata only; RolesGuard reads it back with Reflector.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
