import 'dotenv/config';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Auth, JWT, Roles & Rate Limiting (e2e)', () => {
  let app: INestApplication<App>;
  const librarianPassword = process.env.SEED_LIBRARIAN_PASSWORD ?? 'librarian123';
  const patronPassword = process.env.SEED_PATRON_PASSWORD ?? 'patron123';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects missing or malformed JWT with 401 on protected routes', async () => {
    await request(app.getHttpServer())
      .post('/books')
      .send({ title: 'Unauthorized Book' })
      .expect(401);

    await request(app.getHttpServer())
      .post('/books')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .send({ title: 'Bad Token Book' })
      .expect(401);
  });

  it('logs in seeded patron and rejects LIBRARIAN-only routes with 403', async () => {
    const patronLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'patron@library.dev',
        password: patronPassword,
      })
      .expect(200);

    const patronToken: string | undefined =
      patronLogin.body?.accessToken ??
      patronLogin.body?.access_token ??
      patronLogin.body?.token;

    expect(patronToken).toBeTruthy();

    await request(app.getHttpServer())
      .post('/books')
      .set('Authorization', `Bearer ${patronToken}`)
      .send({ title: 'Forbidden Patron Book' })
      .expect(403);
  });

  it('logs in seeded librarian and returns a token', async () => {
    const librarianLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'librarian@library.dev',
        password: librarianPassword,
      })
      .expect(200);

    const librarianToken: string | undefined =
      librarianLogin.body?.accessToken ??
      librarianLogin.body?.access_token ??
      librarianLogin.body?.token;

    expect(librarianToken).toBeTruthy();
  });

  it('enforces rate limit of 5 attempts per minute on POST /auth/login with 429', async () => {
    const statuses: number[] = [];

    for (let i = 0; i < 6; i++) {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'patron@library.dev',
          password: 'wrong-password-check',
        });
      statuses.push(res.status);
    }

    expect(statuses).toContain(429);
  });
});
