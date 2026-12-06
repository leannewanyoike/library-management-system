# Library Management System

A full-stack library app where patrons search the catalog, keep a reading list, borrow books and book study spaces, and librarians manage loans, returns, fines and bookings. Built by a team of five for the capstone.

**Live app:** https://library-management-system-one-eta-80.vercel.app
**Live API:** https://library-management-api-tpi5.onrender.com
<!-- REVIEW(Emmanuel): add the line below once the demo is recorded.
**Demo video:** <link>
-->

> The API runs on Render's free plan and sleeps after about 15 minutes idle. The first request after a quiet spell can take up to a minute; after that it is fast.

## Why this project: SDG 4 and SDG 10

- **SDG 4, Quality Education:** students can find a book, see whether a copy is free, borrow it and reserve a quiet study space, all from a phone.
- **SDG 10, Reduced Inequalities:** popular books are scarce. The waitlist gives every patron a fair, first-come, first-served place in line, instead of the copy going to whoever happens to check at the right moment. Fines are calculated by the server, the same way for everyone.

## Features

**Anyone (no account needed)**
- Search the catalog by title or author, filter by genre, sort and page through results
- Book detail pages with copies, ISBN and reviews
- A reading list saved in the browser, merged into the account on login
- Star ratings and reviews on every book, with an average and a 1-5 star breakdown

**Patrons**
- Register and log in (JWT); the reading list syncs to the account, with statuses Want to read, Reading, Finished
- Request to borrow a book; see due dates, overdue status and fines in **My library**
- Book a study space for a date and time, with taken slots shown and double bookings refused
- Waitlist for books whose copies are all out: join, see your place in line, accept or decline when a copy is offered
- Write, edit and delete your own reviews (one per book) 

**Librarians**
- Add, edit and delete books and genres through the API (no admin screen for this yet)
- Approve, lend, return or cancel borrow requests; fines are calculated on return (KES 10 per day late)
- See and cancel study-space bookings
- See the waitlist queue for each book
- Library statistics through the API (`GET /admin/stats`): catalog, members, loans, overdue, fines, bookings and the most requested books

## Screenshots

<!-- REVIEW(Emmanuel/Josephine): Josephine adds the images to docs/screenshots/ with these names, then remove this comment's opening and closing lines so the table shows.

| Catalog | Book detail with reviews |
|---|---|
| ![Catalog](docs/screenshots/catalog.png) | ![Book detail](docs/screenshots/book-detail.png) |

| My library with a waitlist offer | Study-space booking |
|---|---|
| ![My library](docs/screenshots/my-library.png) | ![Booking form](docs/screenshots/booking.png) |

| Librarian: waitlist queues | Phone view |
|---|---|
| ![Admin waitlist](docs/screenshots/admin-waitlist.png) | ![Phone view](docs/screenshots/mobile.png) |
-->

Screenshots are being added; meanwhile, try the [live app](https://library-management-system-one-eta-80.vercel.app) with the demo accounts below.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS v4, axios |
| Backend | NestJS 12 (TypeScript), Passport JWT, class-validator, @nestjs/throttler |
| Database | PostgreSQL on Neon, Prisma 7 ORM and migrations |
| Testing | Jest and Supertest (unit and e2e), Postman collection |
| Hosting | Render (API), Vercel (client) |
| CI | GitHub Actions: lint, unit tests, e2e tests against Postgres, and builds on every pull request |

```text
library-management-system/
├── api/          NestJS API: src/ (one folder per feature), prisma/ (schema, migrations, seed), test/ (e2e)
├── client/       React app: pages/, components/, context/ (auth, reading list), api/client.js
├── docs/         Postman collection, waitlist spec, team kits, screenshots
├── scripts/      smoke-test.mjs: checks the live deployment
└── .github/      CI workflow
```

## Getting started (local)

You need Node.js 24 and a PostgreSQL database (a free Neon project works).

1. Clone the repo:

   ```bash
   git clone https://github.com/leannewanyoike/library-management-system.git
   cd library-management-system
   ```

2. Set up and start the API:

   ```bash
   cd api
   npm install
   cp .env.example .env          # fill in DATABASE_URL and JWT_SECRET (32+ characters)
   npx prisma migrate deploy     # create the tables
   npx prisma generate           # build the typed Prisma client
   npx prisma db seed            # sample genres, books, users, spaces, loans and a booking
   npm run start:dev             # http://localhost:3000
   ```

3. In a second terminal, start the client:

   ```bash
   cd client
   npm install
   npm run dev                   # http://localhost:5173 (reads VITE_API_URL from client/.env)
   ```

On Windows, `setup.ps1` in the repo root runs these steps for both the API and the client.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Librarian | `librarian@library.dev` | `librarian123` |
| Patron | `patron@library.dev` | `patron123` |

The seed also creates 16 books across 4 genres, 5 study spaces, a booking for tomorrow, and borrow requests in several states, including an overdue loan.

## Testing

```bash
cd api
npm test              # unit tests: fine calculator, due dates, borrow status rules, booking rules, guards
npm run test:e2e      # e2e tests with Supertest against a test database (never production)
npm run test:cov      # unit tests with a coverage report
```

The riskiest logic, and where it is tested:

| Risk | Tested by |
|---|---|
| Wrong fine for a late return | `fine-calculator.spec.ts`, `due-date.spec.ts` |
| Illegal borrow status jumps (e.g. REQUESTED to RETURNED) | `borrow-status.spec.ts` |
| Overlapping study-space bookings | `booking-rules.spec.ts` |
| Patrons reaching librarian routes | `admin-borrow-requests.controller.spec.ts` (borrow, booking and waitlist admin controllers), `roles.guard.spec.ts`, `e2e-auth-and-roles.e2e-spec.ts` (Simon: 401 without a token, 403 for a patron) |
| Password guessing on login | `e2e-auth-and-roles.e2e-spec.ts` (Simon: 429 after 5 attempts a minute) |
| Waitlist skipping someone or offering one copy twice | `waitlist-rules.spec.ts`, `waitlist.service.spec.ts` (queue order, 48-hour offers, an accepted offer holding the copy) |
| Copies shown as free when they're reserved, on loan or offered | `availability.spec.ts` |
| Someone editing or deleting another person's review | `review-rules.spec.ts` (only the author or a librarian) |

Every pull request into `main` runs lint, unit tests, e2e tests against a throwaway Postgres database, and both builds in GitHub Actions (`.github/workflows/ci.yml`). How to run the tests against the QA database: [api/TESTING.md](api/TESTING.md).

## Deployment

The API is on Render and the client on Vercel; both redeploy on every merge to `main`. To check the live app:

```bash
node scripts/smoke-test.mjs
```

Steps, environment variables and every issue we hit: [DEPLOYMENT.md](DEPLOYMENT.md).

## API reference

Seeded accounts: `librarian@library.dev` / `librarian123` (LIBRARIAN) and `patron@library.dev` / `patron123` (PATRON).

| Method | Route | Access |
|--------|-------|--------|
| POST | `/auth/register` | Public. Always creates a PATRON. |
| POST | `/auth/login` | Public. Rate-limited to 5 attempts per minute. |
| GET | `/users/profile` | Any logged-in user (Bearer token) |
| GET | `/books?genreId=&search=&page=&limit=&sort=&order=` | Public. `search` matches title or author; `limit` defaults to 10 (max 100); `sort` is `title` or `author`, `order` is `asc` or `desc`. |
| GET | `/books/:id` | Public; includes `availableCopies` and `waitlistCount` so the UI can pick the right button |
| GET | `/books/:id/availability` | Public: copies free / reserved / on loan, pending requests, waitlist count and the next due date |
| GET | `/books/:bookId/reviews?page=&limit=&sort=` | Public: paginated reviews with average, count and 1-5 star distribution; `sort` is `newest`, `oldest`, `highest` or `lowest` |
| POST | `/books/:bookId/reviews` | Logged-in user: `{ rating, comment? }`; 409 if they already reviewed that book |
| GET | `/reviews/mine` | Logged-in user: their own reviews, with the book they reviewed |
| PATCH / DELETE | `/reviews/:id` | The review's author or a LIBRARIAN |
| POST / PATCH / DELETE | `/books`, `/books/:id` | LIBRARIAN only |
| GET | `/genres`, `/genres/:id` | Public |
| GET / DELETE | `/reading-list` | Logged-in user: get or clear **their own** list |
| POST | `/reading-list` | Logged-in user: add `{ bookId, status? }` (adding twice just updates the status) |
| PATCH / DELETE | `/reading-list/:bookId` | Logged-in user: change status (`WANT_TO_READ`, `READING`, `FINISHED`) or remove |
| POST | `/borrow-requests` | Logged-in user: request a book `{ bookId, note? }` (409 if they already have an open request for it) |
| GET | `/borrow-requests/mine` | Logged-in user: their requests, with `isOverdue` and `accruedFine` |
| PATCH | `/borrow-requests/:id/cancel` | Logged-in user: cancel their own request before pickup |
| PATCH | `/borrow-requests/:id` | LIBRARIAN: `{ status, dueDate?, note? }`; returning a late book calculates `fineAmount` |
| POST | `/waitlist` | Logged-in user: join `{ bookId }`; only when every copy is in use, otherwise 409 |
| GET | `/waitlist/mine` | Logged-in user: their queue entries, with queue position or a live 48-hour offer |
| DELETE | `/waitlist/:id` | Logged-in user: leave the queue (`204`) |
| POST | `/waitlist/:id/accept` | Logged-in user: accept an offer; creates an `APPROVED` borrow request that holds the copy for pickup |
| POST | `/waitlist/:id/decline` | Logged-in user: decline an offer; the copy goes to the next patron |
| GET | `/admin/waitlist?bookId=` | LIBRARIAN: ordered queue per book, with patron name and email |
| GET | `/spaces` | Public: study spaces for the booking form |
| GET | `/bookings/availability?spaceId=&date=` | Public: times already taken that day |
| POST | `/bookings` | Logged-in user: `{ spaceId, date, startTime, endTime, purpose? }`; 409 if it overlaps a confirmed booking |
| GET | `/bookings/mine`, PATCH `/bookings/:id/cancel` | Logged-in user: their bookings / cancel one |
| GET | `/admin/borrow-requests?status=` | LIBRARIAN |
| PATCH | `/admin/borrow-requests/:id` | LIBRARIAN (same rules as `PATCH /borrow-requests/:id`) |
| GET | `/admin/bookings?date=&status=` | LIBRARIAN |
| PATCH | `/admin/bookings/:id/cancel` | LIBRARIAN |
| GET | `/admin/stats` | LIBRARIAN: catalog, membership, circulation, fines, bookings and the most requested books |
| POST | `/reading-list/merge` | Logged-in user: merge a guest's list `{ items: [{ bookId, status }] }`; books already saved keep their status, unknown books are skipped |
| POST / PATCH / DELETE | `/genres`, `/genres/:id` | LIBRARIAN only |

`GET /books` returns `{ data: [...], meta: { total, page, limit, totalPages } }`.

**How a protected request is checked:** `JwtAuthGuard` verifies the Bearer token with `JWT_SECRET` and `JwtStrategy.validate()` puts `{ userId, role }` on `req.user`. `RolesGuard` then reads the roles attached by `@Roles('LIBRARIAN')` (via `Reflector`) and compares them with `req.user.role`. No token: 401. Wrong role: 403.

**Errors** use Nest's built-in exceptions: invalid body or query 400, missing record 404, duplicate ISBN/email/genre name 409, deleting a genre that still has books 409.

To try every endpoint, import `docs/postman_collection.json` into Postman and run the collection. The login requests save tokens into collection variables automatically.


## Design decisions

### Data model

| Model    | Purpose | Key relations |
|----------|---------|---------------|
| `Genre`  | A category such as Fiction or Mystery. `name` is unique. | has many `Book` |
| `Book`   | A title in the catalog. `isbn` is unique; `totalCopies` defaults to 1. | belongs to one `Genre` (`genreId`), has many `Review` |
| `User`   | A library account with a `role`. `email` is unique. | has many `Review` |
| `Review` | A user's 1–5 rating and optional comment on a book. | belongs to one `Book` (`bookId`) and one `User` (`userId`) |
| `ReadingListItem` | A book on a user's reading list, with a `ReadingStatus`. Unique per user + book. | belongs to one `User` and one `Book` (both cascade on delete) |
| `BorrowRequest` | A patron's request for a book, with a `BorrowStatus`, dates and `fineAmount`. Stores a snapshot of the title and author. | belongs to one `User`; `bookId` is set to null if the book is deleted |
| `Space` | A bookable study room with a capacity. | has many `Booking` |
| `Booking` | One reservation of a space for a date and `HH:MM` time window, with a `BookingStatus`. | belongs to one `User` and one `Space` |
| `Role`   | Enum: `PATRON` (default) or `LIBRARIAN`. | used by `User.role` |

### Why Book references Genre instead of embedding it

Each book stores a `genreId` foreign key that points at a row in the `Genre` table, declared in Prisma with `@relation(fields: [genreId], references: [id])`. The alternative would be to embed the genre in the book itself, for example as a `genre: String` column.

We chose a reference because:

- **One source of truth.** A genre's name lives in exactly one row. Renaming "Sci-Fi" to "Science Fiction" is a single update, instead of an update to every book that uses it, where one missed row leaves the catalog inconsistent.
- **No typos or near-duplicates.** With a free-text column, "Mystery", "mystery" and "Mystry" would quietly become three different genres. A foreign key can only point at a genre that exists, and `Genre.name` is `@unique`, so the database itself enforces a clean, fixed list.
- **Genres are things in their own right.** The app needs to list all genres, count books per genre and filter by genre. Those are simple, indexed queries against a `Genre` table, rather than a `SELECT DISTINCT` over free text.
- **Room to grow.** A genre can gain its own fields later (description, display order, a parent genre) without touching the `Book` table.
- **Safe deletes.** The relation uses Prisma's default referential action for a required relation (`Restrict`), so a genre that still has books cannot be deleted by accident, and no book is left pointing at a genre that no longer exists.

The trade-off is that reading a book together with its genre needs a join (`include: { genre: true }` in Prisma). For a catalog, that join is cheap and the consistency is worth far more.

The same thinking applies to `Review`, which references both `Book` (`bookId`) and `User` (`userId`) instead of copying book titles or user names into each review. Reviews use `onDelete: Cascade`, so deleting a book or a user removes their reviews too. A `@@unique([userId, bookId])` constraint limits each user to one review per book.

### Other decisions

- **`Role` is an enum, not a string.** The database only accepts `PATRON` or `LIBRARIAN`, and TypeScript autocompletes and checks the value. New users default to `PATRON`.
- **Integer auto-increment IDs.** They're simple and readable for a learning project. UUIDs would be a better choice if IDs were ever exposed publicly or generated outside the database.
- **Passwords are hashed** with `bcrypt` (10 salt rounds), even in seed data, so the database never holds plain-text passwords.
- **`isbn` is optional but unique.** Not every item has an ISBN, but no two books can share one.
- **The connection string is never committed.** It lives in `.env` (git-ignored). `.env.example` shows the expected shape with a placeholder.

### Week 5: Borrowing, bookings and fines

- **Status enums.** `BorrowStatus` (REQUESTED, APPROVED, BORROWED, RETURNED, OVERDUE, CANCELLED) and `BookingStatus` (CONFIRMED, CANCELLED) are Postgres enums, so a typo like `'Returned'` is rejected by both TypeScript and the database instead of silently breaking a filter. The allowed status changes live in one place (`borrow-status.ts`), so a request can't jump from REQUESTED straight to RETURNED.
- **Snapshot of the book.** A `BorrowRequest` copies `bookTitle` and `bookAuthor` when it's created. It's a historical record: editing or deleting the catalog entry later must not change what was borrowed. That's also why `bookId` is optional with `onDelete: SetNull`, unlike `Review`, which cascades.
- **Fines are calculated on the server.** When a librarian marks a book RETURNED, the service calls the pure `calculateFine(dueDate, returnDate, ratePerDay)` with the stored due date and the server's clock (KES 10 per day by default, `FINE_RATE_PER_DAY` in `.env`). The DTO has no `fineAmount` field, and `whitelist: true` strips one if a client sends it. Books are due by 23:59 library time on their due day, so "3 days late" always means 3 days' fine.
- **Copies are respected.** A request can only be approved while fewer than `totalCopies` copies are approved or out.
- **No double bookings.** Before saving, `POST /bookings` runs `findFirst` for a confirmed booking in the same space and day where `existing.start < new.end AND existing.end > new.start`. That condition catches partial overlaps, not just identical slots, while back-to-back bookings (12:00-13:00 after 10:00-12:00) are allowed. The check and the insert run in one `SERIALIZABLE` transaction, so two people booking the same slot at the same instant can't both succeed (tested with 8 simultaneous requests: one 201, seven 409s).
- **Admin routes reuse the existing auth guards.** `AdminBorrowRequestsController` (`api/src/borrow-requests/`) and `AdminBookingsController` (`api/src/bookings/`) each add `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles('LIBRARIAN')` once at the class level. No new security code was needed, and a unit test fails if either guard or the role tag is removed.
- **Prisma Client.** `schema.prisma` uses `provider = "prisma-client-js"`, so `npx prisma generate` writes the client to `node_modules/@prisma/client` and the code imports it from `@prisma/client`. It connects through the `@prisma/adapter-pg` driver adapter.

### Week 6: Book waitlist (advanced feature)

- **First-come, first-served.** When every copy of a book is out, reserved or already offered to someone, a patron can join the waitlist (`POST /waitlist`). The entry records the queue order (`createdAt`, then `id`) and `GET /waitlist/mine` returns the patron's live position.
- **A freed copy is offered for 48 hours.** Returning a `BORROWED` request, or cancelling an `APPROVED` pickup, calls `WaitlistService.offerNext(tx, bookId)` inside the same transaction. The first `WAITING` entry becomes `OFFERED`; declining or expiry passes the copy to the next patron.
- **Accepting keeps the copy.** Accepting creates an `APPROVED` borrow request (note "From the waitlist"), which holds the copy until pickup. A `REQUESTED` request would not hold it, so a patron who never queued could be approved first.
- **Offers hold a copy.** `availableCopies` subtracts both `APPROVED`/`BORROWED`/`OVERDUE` requests and `OFFERED` waitlist entries, and the librarian's approve check does the same. A copy can't be promised to two people.
- **Expiry is lazy but never skipped.** Every waitlist read or write expires overdue offers and passes each copy on, so no cron job is required. Joining, offering and accepting run in `SERIALIZABLE` transactions; a Prisma `P2034` becomes a 409 "Please try again".
- **Same guards as the rest of the admin area.** `GET /admin/waitlist` reuses `JwtAuthGuard` + `RolesGuard` with `@Roles('LIBRARIAN')`, and the rules are covered by unit tests in `api/src/waitlist/`.

### Prisma vs. a document database

In a document database such as MongoDB, the natural move would be to embed the genre (or even the reviews) inside each book document and read everything back in one query. Prisma made us design the **relationships first**. Every link needs a foreign-key field *and* a relation field on both sides (`genreId` + `genre` on `Book`, `books Book[]` on `Genre`). Related data never comes back unless we ask for it with `include`. That felt stricter and more verbose at first. In return, the database enforces consistency that a document store would leave to application code, and every query result is fully typed. Changing the shape of the data also means writing a migration rather than just saving documents with a new shape, which is extra work but leaves a clear history of every schema change.

## Team

| Member | Role |
|---|---|
| Emmanuel | Team Lead / PM |
| Steve | Backend Lead |
| Josephine | Frontend Lead |
| Simon | QA Lead |
| Lianne | Deployment & DevOps Lead |

The app started from Lianne's Weeks 1–5 project; the Week 6 work above was built by the team. What each of us built: [CONTRIBUTIONS.md](CONTRIBUTIONS.md).
