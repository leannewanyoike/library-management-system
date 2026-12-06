import type { Request } from 'express';
import type { AuthUser } from './jwt-payload';

// An Express request after JwtAuthGuard has run: Passport has attached the
// logged-in user (from JwtStrategy.validate()) as req.user.
// Use it on any route behind JwtAuthGuard: getProfile(@Req() req: AuthenticatedRequest)
export type AuthenticatedRequest = Request & { user: AuthUser };
