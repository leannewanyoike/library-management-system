import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/client';
import { RolesGuard } from './roles.guard';

function contextFor(user?: { userId: number; role: Role }): ExecutionContext {
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  function requireRoles(roles: Role[] | undefined) {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  }

  afterEach(() => jest.restoreAllMocks());

  it('allows any request when the route has no @Roles()', () => {
    requireRoles(undefined);
    expect(guard.canActivate(contextFor())).toBe(true);
  });

  it('allows a librarian on a LIBRARIAN route', () => {
    requireRoles(['LIBRARIAN']);
    expect(
      guard.canActivate(contextFor({ userId: 1, role: 'LIBRARIAN' })),
    ).toBe(true);
  });

  it('blocks a patron on a LIBRARIAN route', () => {
    requireRoles(['LIBRARIAN']);
    expect(guard.canActivate(contextFor({ userId: 2, role: 'PATRON' }))).toBe(
      false,
    );
  });

  it('blocks when there is no req.user (JwtAuthGuard missing)', () => {
    requireRoles(['LIBRARIAN']);
    expect(guard.canActivate(contextFor())).toBe(false);
  });
});
