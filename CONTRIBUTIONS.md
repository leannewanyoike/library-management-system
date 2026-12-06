# Contributions

Each entry describes what that person personally built. Commit history and pull requests back these up.

## Emmanuel: Team Lead / PM
- Coordinated the team: roles, branching plan and merge order.
- Wrote and finalised the project README: features, SDG framing, tech stack, setup, API reference, design decisions and the team section (PR #3, PR #9).
- Added the screenshots to the README and merged the screenshots pull request (PR #12).
- Reviewed the team's pull requests and kept the docs consistent with what is merged.
- Wrote this contributions log.
- Recorded the intro, SDGs and team scenes of the demo video.

## Steve: Backend Lead
- Built the reviews API in `api/src/reviews/` (controllers, service, module, DTOs, and the rating rules in `review-rules.ts` with unit tests).
- Built the book availability logic in `api/src/books/availability.ts`, with unit tests (`availability.spec.ts`).
- Built the librarian dashboard statistics in `api/src/admin/` (`admin.controller.ts`, `admin.service.ts`, and `library-day.ts` with unit tests).
- Built the overdue automation: `POST /admin/borrow-requests/sync-overdue` in `admin-borrow-requests.controller.ts`, which calls `markOverdue()` in `borrow-requests.service.ts` to flag late loans.
- Built the waitlist API in `api/src/waitlist/` (PR #5): the `Waitlist` model and migration, joining and leaving the queue, offering a returned copy to the first person in line for 48 hours, accept and decline, expiry, the librarian's queue view, and unit tests (`waitlist-rules.spec.ts`, `waitlist.service.spec.ts`).

## Josephine: Frontend Lead
- Built `WaitlistButton.jsx` on the book detail page: join the waitlist, see your place in line, and leave.
- Built `WaitlistSection.jsx` and added it to `MyLibraryPage.jsx`, so patrons can see their waitlist entries.
- Added the admin waitlist screen (`pages/admin/AdminWaitlistPage.jsx`) with a tab in `AdminNav.jsx`.
- Wrote `api/waitlist.js`, the client-side calls for the waitlist.
- Updated `Navbar.jsx` for the waitlist.
- Added the reviews API client (`api/reviews.js`) and merged reviews and the waitlist into the book detail and My library pages.
- Fixed import paths and file-name casing so the client builds on Linux (Vercel).
- Recorded the book page, reading list, borrowing and reviews scenes of the demo video.

## Simon: QA Lead
- Stabilised end-to-end test execution (`test/app.e2e-spec.ts`).
- Wrote `test/e2e-auth-and-roles.e2e-spec.ts`, covering missing or invalid JWT (401), patrons blocked from librarian routes (403), login as the seeded librarian and patron, and login rate limiting (429).
- Ran all unit and e2e suites against a dedicated QA database, kept separate from production.
- Wrote `api/TESTING.md` (test setup, migrations and seeding).

## Lilian: Deployment & DevOps Lead

- Set up the shared repository. The app started from my Weeks 1–5 project, and I added the team as collaborators.
- Deployed the API to Render and the client to Vercel. Both redeploy on every merge to `main`, and a Vercel rewrite makes links like `/books/3` work on refresh.
- Configured production:
  - CORS limited to the Vercel site through `CORS_ORIGIN`.
  - `DATABASE_URL` and `JWT_SECRET` kept in Render only, never in the repo.
  - `dotenv` made a runtime dependency, and Node pinned to 24.x.
- Set up continuous integration in `.github/workflows/ci.yml`, which runs on every pull request:
  - API lint, unit tests and build.
  - e2e tests against a throwaway Postgres database.
  - Client lint and build.
- Wrote the smoke test, `scripts/smoke-test.mjs`. It wakes the free server, then checks the live API, login rejection, librarian-only routes, CORS and client deep links.
- Wrote `DEPLOYMENT.md`: the Render and Vercel settings, environment variables, how migrations run in production, and each issue we hit with its fix.
- Integrated and reviewed the team's branches:
  - Merged Steve's backend and waitlist work.
  - Reproduced and fixed a waitlist bug: accepting an offer now creates an APPROVED request, so the copy stays held for the person who was first in line.
  - Reviewed Josephine's frontend branches and fixed the build errors (import paths for the reviews and waitlist API files).
- Fixed three waitlist screen issues found during the live test (PR #10):
  - My library now refreshes after accepting an offer.
  - The book page no longer offers "Join waitlist" to the patron who already has the copy.
  - The waitlist history is now visible.
- Refactored the controllers to share one `AuthenticatedRequest` type (PR #8).
- Tested the live deployment end to end: guest, patron and librarian flows, the full waitlist cycle, and the Render log confirming the waitlist migration ran.
- Put together the demo video and recorded the stack, setup, deployment and future-improvements scenes.

**AI use:** I used Claude (an AI assistant) to help draft code, the CI workflow, documentation and the demo video. I reviewed, ran and tested everything before it was merged, and did the deployment and live testing myself.
