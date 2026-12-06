# Contributions

Each entry describes what that person personally built. Commit history and pull requests back these up.

## Emmanuel: Team Lead / PM
- Coordinated the team: roles, branching plan, and merge order. <!-- TODO: confirm -->
- Wrote and finalised the project README (features, tech stack, setup, API reference, design decisions).
- Reviewed the team's branches and pull requests, and kept the docs consistent with what is merged. <!-- TODO: confirm -->
- Wrote this contributions log and the peer-facing documentation. <!-- TODO: add anything else you built -->

## Stephen: Backend Lead
All of the work below was merged in PR #1 (`feat/backend-push`).
- Built the reviews API in `api/src/reviews/` (controllers, service, module, DTOs, and the rating rules in `review-rules.ts` with unit tests).
- Built the book availability logic in `api/src/books/availability.ts`, with unit tests (`availability.spec.ts`).
- Built the librarian dashboard statistics in `api/src/admin/` (`admin.controller.ts`, `admin.service.ts`, and `library-day.ts` with unit tests).
- Built the overdue automation: `POST /admin/borrow-requests/sync-overdue` in `admin-borrow-requests.controller.ts`, which calls `markOverdue()` in `borrow-requests.service.ts` to flag late loans.

## Josephine: Frontend Lead
- Built `WaitlistButton.jsx` on the book detail page: join the waitlist, see your place in line, and leave.
- Built `WaitlistSection.jsx` and added it to `MyLibraryPage.jsx`, so patrons can see their waitlist entries.
- Added the admin waitlist screen (`pages/admin/AdminWaitlistPage.jsx`) with a tab in `AdminNav.jsx`.
- Wrote `api/waitlist.js`, the client-side calls for the waitlist.
- Updated `Navbar.jsx` for the waitlist.
- Merged reviews and the waitlist into the book detail and My library pages.
<!-- TODO(Josephine): confirm each bullet; add UI polish work once it is on a branch -->

## Simon: QA Lead
- Stabilised end-to-end test execution (`test/app.e2e-spec.ts`).
- Wrote `test/e2e-auth-and-roles.e2e-spec.ts`, covering missing or invalid JWT (401), patrons blocked from librarian routes (403), login as the seeded librarian and patron, and login rate limiting (429).
- Ran all unit and e2e suites against a dedicated QA database, kept separate from production.
- Wrote `api/TESTING.md` (test setup, migrations and seeding).

## Lianne: Deployment & DevOps Lead
- Deployed the API to Render and the client to Vercel, with a rewrite rule so links like `/books/3` work on refresh. Both redeploy on every merge to `main`.
- Configured production: CORS limited to the Vercel site via `CORS_ORIGIN`, `DATABASE_URL` and `JWT_SECRET` kept in Render only, `dotenv` as a runtime dependency, Node pinned to 24.x.
- Set up continuous integration (`.github/workflows/ci.yml`): API lint, unit tests and build; e2e tests against a throwaway Postgres database; client lint and build.
- Wrote the smoke test (`scripts/smoke-test.mjs`) that checks the live API, login rejection, librarian-only routes, CORS and client deep links after each deploy.
- Wrote `DEPLOYMENT.md`: setup steps, environment variables, and every issue hit with its fix.