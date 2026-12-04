# Kit: Emmanuel, Team Lead / PM

You own the process, the README and the submission. Presentation & Documentation is **50% of the grade**, so most of your marks come from your docs and the demo.

## Day 1: set up

- [ ] Get admin access to `leannewanyoike/library-management-system` from Lianne (Settings > Collaborators > role **Admin**), or ask her to transfer it to you.
- [ ] Add Josephine, Lilian and member 4 as collaborators (role **Write**).
- [ ] Protect `main` (Settings > Branches > Add rule for `main`):
  - Require a pull request before merging, with **1 approval**
  - Require status checks to pass: `API - lint, unit tests, build`, `API - e2e tests against Postgres`, `Client - lint, build` (they appear once the CI workflow has run on a PR)
  - Do not allow bypassing the above settings
- [ ] Create a GitHub Project board (Projects > New > Board) with columns To do / In progress / In review / Done. One card per checklist item in each kit in `docs/team/`, assigned to its owner.
- [ ] Run the kickoff: everyone reads `docs/waitlist-spec.md`; the Backend Lead and Josephine agree the API contract today.

## Days 1–2: integration

- [ ] Ask each teammate for their Weeks 1–5 repo. Compare with this one and list anything theirs does better (a nicer component, a test, a validation rule).
- [ ] Each good piece goes in as a small PR **by the person who wrote it**, so the history shows their work.
- [ ] Daily 10-minute check-in: done yesterday, doing today, blocked by. Keep notes in a GitHub Discussion or the board.

## Days 3–6: reviews and docs

- [ ] Review every PR within a day. Leave real comments (what you checked, a question, a suggestion); the reviews are graded evidence.
- [ ] Rewrite `README.md` to cover everything the brief asks for:
  1. One-paragraph summary and the **SDG link** (SDG 4 Quality Education; SDG 10 Reduced Inequalities via the waitlist)
  2. **Live URLs**: client https://library-management-system-one-eta-80.vercel.app and API https://library-management-api-tpi5.onrender.com
  3. **Features list**: catalog search and filters, auth with roles, reading list (guest + synced), borrowing with due dates and fines, study-space booking, librarian admin, waitlist
  4. **Tech stack**: NestJS 12, Prisma 7, PostgreSQL (Neon), React 19 + Vite + Tailwind v4, Jest + Supertest, Render, Vercel, GitHub Actions
  5. **Setup instructions** (keep the existing ones), demo accounts, how to run tests
  6. **Screenshots** from Josephine, in `docs/screenshots/`
  7. Links to `DEPLOYMENT.md`, `TESTING.md`, `CONTRIBUTIONS.md`
- [ ] Write the Google Doc you submit: links to the repo, the live app, README, the demo recording, and each member's contribution entry.
- [ ] Write your own entry in `CONTRIBUTIONS.md`.

## Demo (5–7 minutes)

Suggested running order, one presenter per part so everyone speaks:

| Time | Part | Who |
|------|------|-----|
| 0:00 | Problem, SDG link, team and roles | Emmanuel |
| 1:00 | Catalog, search, reading list, borrowing, booking | Josephine |
| 2:30 | Waitlist end to end: join, return a copy as librarian, offer, accept | Member 4 + Josephine |
| 4:00 | Tests: CI checks on a PR, e2e run | Lilian |
| 5:00 | Deployment: live URLs, CI, smoke test | Lianne |
| 5:45 | What we learned, Q&A | Emmanuel |

Rehearse twice on the live site. Ask Lianne to run `node scripts/smoke-test.mjs` 10 minutes before, so the free Render API is awake. Record a backup video in case the live demo fails.

**Branch names:** `docs/readme`, `docs/submission`
