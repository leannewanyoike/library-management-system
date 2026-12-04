# Contributions

One entry per team member, written by that person, describing what they personally built. Link your own pull requests so a reader can check the work against the commit history.

The repository started from Lianne's Weeks 1–5 project (catalog, auth, reading list, borrowing with fines, study-space booking and admin pages). Work added during the capstone is listed per person below.

| Member | Role | GitHub |
|--------|------|--------|
| Emmanuel | Team Lead / PM | `@...` |
| Member 4 (to confirm) | Backend Lead | `@...` |
| Josephine | Frontend Lead | `@...` |
| Lilian | QA Lead | `@...` |
| Lianne | Deployment & DevOps Lead | `@leannewanyoike` |

---

## Emmanuel — Team Lead / PM

**What I built**

- 

**Pull requests:** #

**What I learned / what was hard**

- 

---

## Member 4 — Backend Lead

**What I built**

- 

**Pull requests:** #

**What I learned / what was hard**

- 

---

## Josephine — Frontend Lead

**What I built**

- 

**Pull requests:** #

**What I learned / what was hard**

- 

---

## Lilian — QA Lead

**What I built**

- 

**Pull requests:** #

**What I learned / what was hard**

- 

---

## Lianne — Deployment & DevOps Lead

_Draft: Lianne to review and edit before submission._

**What I built**

- The base repository the team built on (Weeks 1–5 app).
- Production deployment: the API on Render (Frankfurt, Node 24, `prisma migrate deploy` at start-up) and the client on Vercel, with a rewrite so deep links work on refresh.
- Production configuration: `CORS_ORIGIN` limited to the Vercel site, `JWT_SECRET` and `DATABASE_URL` kept in Render only, `dotenv` moved to runtime dependencies, Node version pinned.
- CI (`.github/workflows/ci.yml`): lint, unit tests and build for the API; e2e tests against a throwaway Postgres; lint and build for the client. Required on every PR into `main`.
- `scripts/smoke-test.mjs`: post-deploy and pre-demo check of the live API, CORS and client.
- `DEPLOYMENT.md`.

**Tools:** I used Claude (an AI assistant) for help with the deployment setup, the CI workflow and the docs, and checked each step myself.

**Pull requests:** #

**What I learned / what was hard**

- 
