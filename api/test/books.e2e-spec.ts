import 'dotenv/config';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

// End-to-end tests for /books, run against a real database with the seed data
// (16 books in 4 genres, one librarian and one patron). The book created here is
// deleted again, so the suite can run more than once against the same database.
describe('Books (e2e)', () => {
  let app: INestApplication<App>;
  let librarianToken: string;
  let patronToken: string;
  let genreId: number;
  let createdId: number | undefined;

  // A 13-digit ISBN nobody else uses, so reruns never collide
  const isbn = `978${Date.now()}`.slice(0, 13);

  const server = () => app.getHttpServer();

  async function login(email: string, password: string): Promise<string> {
    const res = await request(server())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);
    return res.body.accessToken as string;
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true })); // same as main.ts
    await app.init();

    librarianToken = await login(
      'librarian@library.dev',
      process.env.SEED_LIBRARIAN_PASSWORD ?? 'librarian123',
    );
    patronToken = await login(
      'patron@library.dev',
      process.env.SEED_PATRON_PASSWORD ?? 'patron123',
    );

    const genres = await request(server()).get('/genres').expect(200);
    genreId = genres.body[0].id;
  });

  afterAll(async () => {
    // Clean up if a test failed before the delete step
    if (createdId) {
      await request(server())
        .delete(`/books/${createdId}`)
        .set('Authorization', `Bearer ${librarianToken}`);
    }
    if (app) await app.close();
  });

  describe('public reads (no login needed)', () => {
    it('GET /books returns a page of books with pagination info', async () => {
      const res = await request(server()).get('/books').expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeLessThanOrEqual(10);
      expect(res.body.meta).toMatchObject({ page: 1, limit: 10 });
      expect(res.body.meta.total).toBeGreaterThanOrEqual(16);
      expect(res.body.data[0].genre).toHaveProperty('name');
    });

    it('pages through results with page and limit', async () => {
      const first = await request(server())
        .get('/books?limit=5&page=1')
        .expect(200);
      const second = await request(server())
        .get('/books?limit=5&page=2')
        .expect(200);

      expect(first.body.data).toHaveLength(5);
      expect(second.body.meta.page).toBe(2);
      const firstIds = first.body.data.map((b: { id: number }) => b.id);
      for (const book of second.body.data) {
        expect(firstIds).not.toContain(book.id);
      }
    });

    it('searches by author, ignoring case', async () => {
      const res = await request(server())
        .get('/books?search=adichie')
        .expect(200);

      const titles = res.body.data.map((b: { title: string }) => b.title);
      expect(titles).toContain('Half of a Yellow Sun');
    });

    it('filters by genre', async () => {
      const res = await request(server())
        .get(`/books?genreId=${genreId}&limit=100`)
        .expect(200);

      expect(res.body.data.length).toBeGreaterThan(0);
      for (const book of res.body.data) {
        expect(book.genreId).toBe(genreId);
      }
    });

    it('rejects an unknown sort field with 400', async () => {
      await request(server()).get('/books?sort=price').expect(400);
    });

    it('GET /books/:id returns one book with its genre', async () => {
      const list = await request(server()).get('/books?limit=1').expect(200);
      const id = list.body.data[0].id;

      const res = await request(server()).get(`/books/${id}`).expect(200);
      expect(res.body).toMatchObject({ id, title: list.body.data[0].title });
      expect(res.body.genre).toHaveProperty('name');
    });

    it('GET /books/:id/availability adds up the copies', async () => {
      const list = await request(server()).get('/books?limit=1').expect(200);
      const id = list.body.data[0].id;

      const res = await request(server())
        .get(`/books/${id}/availability`)
        .expect(200);
      const a = res.body;
      expect(a.availableCopies + a.reservedCopies + a.onLoanCopies).toBe(
        a.totalCopies,
      );
    });

    it('returns 404 for a book that does not exist, 400 for a bad id', async () => {
      await request(server()).get('/books/999999').expect(404);
      await request(server()).get('/books/abc').expect(400);
    });
  });

  describe('who may change the catalog', () => {
    const book = () => ({
      title: 'Should Not Exist',
      author: 'Nobody',
      isbn,
      totalCopies: 1,
      genreId,
    });

    it('rejects create, update and delete without a token (401)', async () => {
      await request(server()).post('/books').send(book()).expect(401);
      await request(server())
        .patch('/books/1')
        .send({ totalCopies: 9 })
        .expect(401);
      await request(server()).delete('/books/1').expect(401);
    });

    it('rejects create, update and delete from a patron (403)', async () => {
      const auth = `Bearer ${patronToken}`;
      await request(server())
        .post('/books')
        .set('Authorization', auth)
        .send(book())
        .expect(403);
      await request(server())
        .patch('/books/1')
        .set('Authorization', auth)
        .send({ totalCopies: 9 })
        .expect(403);
      await request(server())
        .delete('/books/1')
        .set('Authorization', auth)
        .expect(403);
    });
  });

  describe('librarian: create, update and delete a book', () => {
    const auth = () => `Bearer ${librarianToken}`;

    it('rejects invalid data with 400', async () => {
      const res = await request(server())
        .post('/books')
        .set('Authorization', auth())
        .send({
          title: '',
          author: 'Test',
          isbn: '12-34',
          totalCopies: 0,
          genreId,
        })
        .expect(400);

      const message = JSON.stringify(res.body.message);
      expect(message).toContain('isbn');
      expect(message).toContain('title');
      expect(message).toContain('totalCopies');
    });

    it('rejects a genre that does not exist with 400', async () => {
      await request(server())
        .post('/books')
        .set('Authorization', auth())
        .send({
          title: 'Lost',
          author: 'Test',
          isbn,
          totalCopies: 1,
          genreId: 999999,
        })
        .expect(400);
    });

    it('creates a book (201) that then shows up in the catalog', async () => {
      const res = await request(server())
        .post('/books')
        .set('Authorization', auth())
        .send({
          title: 'The River and the Source',
          author: 'Margaret Ogola',
          isbn,
          totalCopies: 2,
          genreId,
          publishedYear: 1994,
        })
        .expect(201);

      createdId = res.body.id;
      expect(res.body).toMatchObject({
        title: 'The River and the Source',
        totalCopies: 2,
      });
      expect(res.body.genre.id).toBe(genreId);

      const search = await request(server())
        .get('/books?search=ogola')
        .expect(200);
      expect(search.body.data.map((b: { id: number }) => b.id)).toContain(
        createdId,
      );
    });

    it('refuses a second book with the same ISBN (409)', async () => {
      await request(server())
        .post('/books')
        .set('Authorization', auth())
        .send({ title: 'Copy', author: 'Test', isbn, totalCopies: 1, genreId })
        .expect(409);
    });

    it('updates only the fields sent (PATCH)', async () => {
      const res = await request(server())
        .patch(`/books/${createdId}`)
        .set('Authorization', auth())
        .send({ totalCopies: 4 })
        .expect(200);

      expect(res.body).toMatchObject({
        id: createdId,
        totalCopies: 4,
        title: 'The River and the Source',
      });
    });

    it('returns 404 when updating a book that does not exist', async () => {
      await request(server())
        .patch('/books/999999')
        .set('Authorization', auth())
        .send({ totalCopies: 2 })
        .expect(404);
    });

    it('deletes the book (204), after which it is gone (404)', async () => {
      await request(server())
        .delete(`/books/${createdId}`)
        .set('Authorization', auth())
        .expect(204);

      await request(server()).get(`/books/${createdId}`).expect(404);
      await request(server())
        .delete(`/books/${createdId}`)
        .set('Authorization', auth())
        .expect(404);
      createdId = undefined;
    });
  });
});
