# Testing Guide - Library Management System API

## Overview
Documents unit and end-to-end (E2E) testing for the NestJS API on branch test/e2e-auth-and-roles.

## Test Environment (Supabase QA Database)
- Project / Ref: library-qa-test (delnvademrtumurwzbpo, eu-west-1)
- Connection: Configure DATABASE_URL in api/.env using the Supabase session pooler string on port 5432 with ?uselibpqcompat=true&sslmode=require.
- JWT Secret: Configure JWT_SECRET in api/.env (at least 32 characters).
- Seeded Accounts: librarian@library.dev (librarian123) and patron@library.dev (patron123).

## Database Setup and Seeding
npx prisma migrate deploy
npx prisma db seed

## Running Tests
npm test
npm run test:e2e

## Auth, RBAC, and Rate-Limit Coverage
- 401 Unauthorized: Protected routes guarded by JwtAuthGuard reject missing or invalid Bearer tokens.
- 403 Forbidden: RolesGuard enforces @Roles('LIBRARIAN') on librarian-only endpoints (such as POST /books) when called by a PATRON token.
- 429 Too Many Requests: POST /auth/login enforces ThrottlerGuard rate limiting after 5 attempts per minute.
