# Contributions

Each entry describes what that person personally built. Commit history and pull requests back these up.

## Emmanuel: Team Lead / PM
- Coordinated the team: roles, branching plan and merge order.
- Wrote and finalised the project README: features, SDG framing, tech stack, setup, API reference, design decisions and the team section (PR #3 and the final README PR#14).
- Reviewed the team's pull requests and kept the docs consistent with what is merged.
- Wrote this contributions log.
- Recorded the intro, SDGs and team scenes of the demo video.

## Steve: Backend Lead
- Built the reviews API in `api/src/reviews/` (controllers, service, module, DTOs, and the rating rules in `review-rules.ts` with unit tests). Merged in PR #1 (`feat/backend-push`).
- Built the book availability logic in `api/src/books/availability.ts`, with unit tests (`availability.spec.ts`). PR #1.
- Built the librarian dashboard statistics in `api/src/admin/` (`admin.controller.ts`, `admin.service.ts`, and `library-day.ts` with unit tests). PR #1.
- Built the overdue automation: `POST /admin/borrow-requests/sync-overdue` in `admin-borrow-requests.controller.ts`, which calls `markOverdue()` in `borrow-requests.service.ts` to flag late loans. PR #1.
- Built the waitlist API in `api/src/waitlist/` (PR #5): the `Waitlist` model and migration, joining and leaving the queue, offering a returned copy to the first person in line for 48 hours, accept and decline, expiry, the librarian's queue view, and unit tests (`waitlist-rules.spec.ts`, `waitlist.service.spec.ts`).

## Josephine: Frontend Lead
- Built `WaitlistButton.jsx` on the book detail page: join the waitlist, see your place in line, and leave.
- Built `WaitlistSection.jsx` and added it to `MyLibraryPage.jsx`, so patrons can see their waitlist entries, with Accept and Decline for an offered copy.
- Added the admin waitlist screen (`pages/admin/AdminWaitlistPage.jsx`) with a tab in `AdminNav.jsx`, and updated `Navbar.jsx` for the waitlist.
- Wrote the client-side API calls for the waitlist (`api/waitlist.js`) and for reviews (`api/reviews.js`).
- Built the reviews and star ratings screens and merged reviews and the waitlist into the book detail and My library pages.
- Accessibility and polish: keyboard focus outlines, reduced-motion support, book cards without a button nested inside a link, and screen-reader announcements for form errors and loading placeholders.
- Fixed import paths and file-name casing so the client builds on Linux (Vercel).
- Recorded the book page, reading list, borrowing and reviews scenes of the demo video.

## Simon: QA Lead
- Stabilised end-to-end test execution (`test/app.e2e-spec.ts`).
- Wrote `test/e2e-auth-and-roles.e2e-spec.ts`, covering missing or invalid JWT (401), patrons blocked from librarian routes (403), login as the seeded librarian and patron, and login rate limiting (429).
- Ran all unit and e2e suites against a dedicated QA database, kept separate from production.
- Wrote `api/TESTING.md` (test setup, migrations and seeding).

## Lianne: Deployment & DevOps Lead
- Set up the shared repository. The app started from her Weeks 1-5 project, and she added the team as collaborators.
- Deployed the API to Render and the client to Vercel. Both redeploy on every merge to `main`, and a Vercel rewrite makes links like `/books/3` work on refresh.
- Configured production: CORS limited to the Vercel site through `CORS_ORIGIN`, `DATABASE_URL` and `JWT_SECRET` kept in Render only, `dotenv` as a runtime dependency, Node pinned to 24.x.
- Set up continuous integration in `.github/workflows/ci.yml`: API lint, unit tests and build; e2e tests against a throwaway Postgres database; client lint and build.
- Wrote the smoke test `scripts/smoke-test.mjs`, which wakes the free server, then checks the live API, login rejection, librarian-only routes, CORS and client deep links.
- Wrote `DEPLOYMENT.md`: Render and Vercel settings, environment variables, how migrations run in production, and each issue hit with its fix.
- Integrated and reviewed the team's branches: merged Steve's backend and waitlist work, fixed a waitlist bug so accepting an offer creates an APPROVED request that holds the copy, and fixed build errors in Josephine's branches.
- Fixed three waitlist screen issues found in live testing (PR #10), and refactored the controllers to share one `AuthenticatedRequest` type (PR #8).
- Tested the live deployment end to end: guest, patron and librarian flows and the full waitlist cycle.
- Put together the demo video and recorded the stack, setup, deployment and future-improvements scenes.
- Added the screenshots to the README and merged the screenshots pull request (PR #12).

**AI use (Lianne):** used Claude (an AI assistant) to help draft code, the CI workflow, documentation and the demo video. She reviewed, ran and tested everything before it was merged, and did the deployment and live testing herself.