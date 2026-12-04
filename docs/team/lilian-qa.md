# Kit: Lilian, QA Lead

You own the e2e tests, the extra unit tests, `TESTING.md` and the final regression pass. CI already runs your e2e tests against a fresh Postgres on every PR (see `.github/workflows/ci.yml`), so they count as soon as they merge.

## Get running

```bash
git checkout main && git pull
git checkout -b test/e2e-auth-and-roles
cd api && npm install
cp .env.example .env     # a TEST database (own Neon branch or local Postgres), never production
npx prisma migrate deploy
npx prisma db seed       # resets the data to a known state
npm run test:e2e
```

Seeded accounts: `librarian@library.dev` / `librarian123`, `patron@library.dev` / `patron123`.

## Test setup that works with this API

Login is rate-limited to 5 per minute, which a test suite hits quickly. Override the guard in the test module, and add the same `ValidationPipe` as `main.ts`:

```ts
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import request from 'supertest';
import { AppModule } from '../src/app.module';

let app: INestApplication;

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideGuard(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    .compile();
  app = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.init();
});

afterAll(() => app.close());

async function login(email: string, password: string) {
  const res = await request(app.getHttpServer()).post('/auth/login').send({ email, password });
  return res.body.accessToken as string;
}
```

## Tasks (one small PR each)

- [ ] **`test/e2e-auth-and-roles`**: `test/auth.e2e-spec.ts`: a patron calling `GET /admin/borrow-requests` and `GET /admin/bookings` gets 403; no token gets 401; `POST /books` as a patron gets 403 and as a librarian gets 201; register always creates a PATRON.
- [ ] **`test/e2e-booking-conflicts`**: `test/bookings.e2e-spec.ts`: an overlapping booking for the same space gets 409; a back-to-back booking (one ends 10:00, the next starts 10:00) gets 201; an end time before the start time gets 400.
- [ ] **`test/e2e-borrow-and-fines`**: `test/borrow.e2e-spec.ts`: request, approve, borrow and return a book on time (fine 0); return the seeded overdue loan and check `fineAmount` equals 10 KES per day late (the API refuses a past `dueDate`, so the seed's overdue loan is the way to test a late return); an illegal jump (REQUESTED to RETURNED) gets 409; a patron can't borrow beyond the copies available.
- [ ] **`test/unit-services`**: `bookings.service.spec.ts` and `borrow-requests.service.spec.ts` with a mocked `PrismaService`.
- [ ] **`test/e2e-waitlist`** (after the waitlist API merges): the scenario at the end of `docs/waitlist-spec.md`.
- [ ] **`docs/testing`**: `TESTING.md`: what each suite covers and why it is risky, how to run unit and e2e tests, and the latest results (paste the summary lines, link a green CI run).
- [ ] **Day 5 regression pass** on the live site, as guest, patron and librarian: search and filters, reading list (guest then log in to merge), borrow request through to return with a fine, booking, admin pages, waitlist. Log each bug as a GitHub issue assigned to its owner, and re-test once fixed.

## Notes

- Tests that create data should use new users (e.g. `register` with a random email) so they don't depend on each other.
- Run `npx prisma db seed` before a local run to start from a clean state.

Commit from your own GitHub account and write your own entry in `CONTRIBUTIONS.md`.
