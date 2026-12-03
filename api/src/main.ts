import 'dotenv/config'; // load .env before anything reads process.env
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // Validate every request body against its DTO; strip undeclared fields
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // Allow the frontend (a different origin) to call this API from the browser.
  // In production, set CORS_ORIGIN to the deployed frontend URL(s), comma-separated,
  // e.g. https://library-catalog.vercel.app. Without it, any origin is allowed.
  const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);
  app.enableCors(
    allowedOrigins.length ? { origin: allowedOrigins } : undefined,
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
