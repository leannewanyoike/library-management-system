# Kit: Member 4, Backend Lead

You own the waitlist API. The contract and rules are in `docs/waitlist-spec.md`; agree any changes with Josephine on Day 1 and update the spec by PR.

## Get running

```bash
git checkout main && git pull
git checkout -b feature/waitlist-schema
cd api && npm install
cp .env.example .env     # use your own Neon branch or local Postgres, never the production DATABASE_URL
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```

## Tasks (one small PR each)

- [ ] **`feature/waitlist-schema`**: add `WaitlistStatus`, `WaitlistEntry` and the relations to `schema.prisma`; run `npx prisma migrate dev --name add_waitlist`; commit the migration folder. Add a seeded queue (e.g. book with 1 copy, borrowed, two patrons waiting) to `prisma/seed.ts` so the demo has data.
- [ ] **`feature/waitlist-rules`**: `src/waitlist/waitlist-rules.ts` with pure functions (e.g. `availableCopies(total, inUse, offered)`, `positionOf(entries, entryId)`, `nextToOffer(entries)`, `isOfferExpired(entry, now)`) and `waitlist-rules.spec.ts`.
- [ ] **`feature/waitlist-api`**: `WaitlistModule`, `WaitlistService`, `WaitlistController` (`/waitlist`), `AdminWaitlistController` (`/admin/waitlist`, `@Roles('LIBRARIAN')`), DTOs with `class-validator`. Use a `Serializable` transaction for join/offer/accept, as in `BookingsService`.
- [ ] **`feature/waitlist-hooks`**: call `offerNext` from `BorrowRequestsService` on `RETURNED` and on cancelling an `APPROVED` request; count `OFFERED` entries in the approve copy check (rule R6); add `availableCopies` and `waitlistCount` to `GET /books/:id`.
- [ ] **`test/waitlist-service`**: `waitlist.service.spec.ts` with a mocked `PrismaService` (see the existing `*.spec.ts` files for the pattern).
- [ ] Add the new routes to `docs/postman_collection.json` and the API table in `README.md`.

## Done means

- `npm run lint`, `npm test` and `npm run build` pass locally, and the CI checks are green on your PR.
- Each rule R1–R10 in the spec is enforced, and R1–R8 have a unit test.
- After merge, Lianne confirms the migration ran on Render (Render logs show `prisma migrate deploy` applying `add_waitlist`).

## Notes

- Never edit an old migration; always add a new one.
- Commit from your own GitHub account; write what you built in `CONTRIBUTIONS.md` yourself.
