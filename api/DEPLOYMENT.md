# Deployment Guide - Library Management System API

## Prerequisites
- Node.js runtime and dependencies installed (npm ci or npm install).
- PostgreSQL / Supabase database provisioned and reachable.
- Production bundle built via npm run build.

## Environment Variables
- DATABASE_URL: PostgreSQL connection string (include pooler/SSL options such as ?uselibpqcompat=true&sslmode=require for Supabase).
- JWT_SECRET: Secret key (at least 32 characters) used to sign and verify JWTs.
- CORS_ORIGIN: Optional comma-separated allowed frontend origin URLs.
- PORT: Optional server port (defaults to 3000).
- OBSERVE_APP_KEY / OBSERVE_APP_SECRET: Optional NestJS Observe telemetry credentials.

## Migrations and Seeding
npx prisma migrate deploy
npx prisma db seed

## Build and Start
npm run build
npm run start:prod

## Post-Deployment Smoke Checks
1. GET / returns HTTP 200 and Hello World!.
2. POST /auth/login authenticates valid users and returns 429 after 5 attempts per minute.
3. Protected endpoints return 401 without a valid JWT and 403 when called without the required role.
