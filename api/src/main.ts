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

  // Allow the frontend (a different origin) to call this API from the browser
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
