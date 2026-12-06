# Advanced feature: book waitlist

**Status:** built. The API was merged in PR #5 (Steve) and the screens in PR #6 (Josephine). One rule changed during review: accepting an offer creates an `APPROVED` borrow request, not `REQUESTED` (R7 below).

**Why (SDG 4 Quality Education, SDG 10 Reduced Inequalities):** popular books are scarce. Today, whoever happens to check the catalog at the right moment gets the returned copy. A first-come, first-served queue makes access to scarce books fair and visible.

## How it works

1. A patron opens a book whose copies are all in use. Instead of **Request to borrow**, they see **Join waitlist (3 waiting)**.
2. They join and see their position: "You are #4 in line".
3. When a copy comes back (a borrow request goes to `RETURNED`, or an `APPROVED` request is cancelled), the first `WAITING` patron is **offered** the copy for 48 hours.
4. The patron accepts (this creates an `APPROVED` borrow request, so the copy stays set aside until they collect it) or declines. If they do neither within 48 hours, the offer expires.
5. On decline or expiry, the copy is offered to the next person. Nobody is skipped, and nobody is offered twice for the same copy.

## Data model

```prisma
enum WaitlistStatus {
  WAITING    // in the queue
  OFFERED    // a copy is held for them until offerExpiresAt
  FULFILLED  // they accepted; a borrow request was created
  DECLINED   // they turned the offer down
  EXPIRED    // the offer ran out
  CANCELLED  // they left the queue
}

model WaitlistEntry {
  id             Int            @id @default(autoincrement())
  bookId         Int
  book           Book           @relation(fields: [bookId], references: [id], onDelete: Cascade)
  userId         Int
  user           User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  status         WaitlistStatus @default(WAITING)
  createdAt      DateTime       @default(now())   // queue order: createdAt, then id
  offeredAt      DateTime?
  offerExpiresAt DateTime?
  updatedAt      DateTime       @updatedAt

  @@index([bookId, status, createdAt])
  @@index([userId])
}
```

Add `waitlist WaitlistEntry[]` to `Book` and `User`. Migration name: `add_waitlist`.

## Rules (the risky logic: unit-test every one)

Put the pure rules in `api/src/waitlist/waitlist-rules.ts` so they can be tested without a database.

| # | Rule | Error |
|---|------|-------|
| R1 | A patron can join only when no copy is free: `availableCopies = totalCopies - (requests in APPROVED, BORROWED, OVERDUE) - (entries OFFERED)` must be 0. | 409 "A copy is available: request it instead" |
| R2 | One active entry (`WAITING` or `OFFERED`) per patron per book. | 409 "You are already on the waitlist for this book" |
| R3 | A patron with an open borrow request for the book can't join. | 409 |
| R4 | Queue order is `createdAt` ascending, then `id` ascending. Position = number of `WAITING` entries ahead + 1. | |
| R5 | When a copy is freed, the first `WAITING` entry becomes `OFFERED` with `offerExpiresAt = now + 48h`. One freed copy = exactly one offer. | |
| R6 | An `OFFERED` entry holds a copy: it counts as in use in R1 and in the librarian's approve check in `BorrowRequestsService.updateStatus`. | |
| R7 | Accept is only allowed by the owner, while `OFFERED` and not expired. It creates an `APPROVED` borrow request (note "From the waitlist") and sets the entry `FULFILLED`. A `REQUESTED` request would not hold the copy, so someone who never queued could be approved first. | 403 / 409 |
| R8 | Decline, expiry or leaving while `OFFERED` passes the copy to the next `WAITING` entry (R5). | |
| R9 | Expiry is checked lazily: every waitlist read or write for a book first expires its overdue offers and passes them on. No cron job needed. | |
| R10 | Joining, offering and accepting run in a `Serializable` transaction, so two patrons can't both take the last place or the same copy (map Prisma `P2034` to 409, as `BookingsService` does). | 409 "Please try again" |

## API

| Method | Route | Access | Body / response |
|--------|-------|--------|-----------------|
| POST | `/waitlist` | Logged-in | `{ bookId }` -> `201` the entry with `position` |
| GET | `/waitlist/mine` | Logged-in | the patron's active and recent entries, each with `book { id, title, author }`, `status`, `position` (when `WAITING`), `offerExpiresAt` (when `OFFERED`) |
| DELETE | `/waitlist/:id` | Owner | leave the queue (`CANCELLED`) -> `204` |
| POST | `/waitlist/:id/accept` | Owner | -> `201` `{ entry, borrowRequest }` |
| POST | `/waitlist/:id/decline` | Owner | -> `200` the entry |
| GET | `/admin/waitlist?bookId=` | LIBRARIAN | queue per book, in order, with patron name and email |

`GET /books/:id` gains two fields so the UI can choose the right button:

```json
{ "id": 3, "title": "...", "totalCopies": 5, "availableCopies": 0, "waitlistCount": 3 }
```

Hook into `BorrowRequestsService`: in the same transaction that sets a request to `RETURNED`, or cancels an `APPROVED` one, call `WaitlistService.offerNext(tx, bookId)`.

## UI

| Where | What |
|-------|------|
| Book detail | If `availableCopies > 0`: the existing **Request to borrow**. Otherwise **Join waitlist (N waiting)**, then "You are #N in line" with a **Leave** link. |
| My library | A **Waitlist** section: position for `WAITING`; for `OFFERED`, a highlighted card "A copy is waiting for you until Fri 14:30" with **Accept** and **Decline**. |
| Navbar | A small dot on **My library** when the patron has an `OFFERED` entry. |
| Admin | **Waitlist** tab in `AdminNav`: books with a queue, expandable to the ordered list of patrons. |

Loading, empty and error states on every new view, as on the existing pages.

## Tests (minimum)

- **Unit** (`waitlist-rules.spec.ts`, `waitlist.service.spec.ts` with mocked Prisma): R1–R8, including "the third person is offered after the first declines and the second's offer expires".
- **E2E** (`test/waitlist.e2e-spec.ts`): fill every copy, two patrons join in order, return a copy, check only patron 1 is `OFFERED`; patron 1 declines, check patron 2 is `OFFERED`; patron 2 accepts, check a borrow request exists.
