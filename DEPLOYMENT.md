# Deployment

Both halves of the app are live and publicly reachable:

| Part | Host | URL |
|------|------|-----|
| API (`api/`) | Render web service, Frankfurt, Free plan | https://library-management-api-tpi5.onrender.com |
| Client (`client/`) | Vercel, Vite preset | https://library-management-system-one-eta-80.vercel.app |
| Database | Neon Postgres | (connection string kept in Render, never in git) |

Every merge to `main` redeploys both automatically: Render and Vercel each watch the GitHub repo.

## API on Render

1. **New > Web Service**, connect the GitHub repo, then set:

   | Setting | Value |
   |---------|-------|
   | Root directory | `api` (only changes under `api/` trigger a new API deploy; client-only merges redeploy Vercel only) |
   | Runtime | Node (version 24.x, picked up from `"engines"` in `api/package.json`) |
   | Region | Frankfurt (EU Central), the closest Render region to the Neon database |
   | Build command | `npm install && npx prisma generate && npm run build` |
   | Start command | `npx prisma migrate deploy && node dist/main.js` |
   | Plan | Free |

2. **Environment variables** (Render > Environment):

   | Variable | Value |
   |----------|-------|
   | `DATABASE_URL` | the Neon connection string (`...?sslmode=require`) |
   | `JWT_SECRET` | at least 32 random characters (Render's **Generate** button) |
   | `CORS_ORIGIN` | `https://library-management-system-one-eta-80.vercel.app` (no trailing slash; several origins can be separated by commas) |

   Render sets `PORT` itself; `main.ts` listens on `process.env.PORT`.

3. `prisma migrate deploy` runs on every start, so new migrations in `main` are applied when the service restarts. It only applies migrations, never resets data. The demo data was loaded once with `npx prisma db seed` from a laptop pointed at the Neon database.

   Migrations applied in production so far: `init`, `add_total_copies`, `add_reading_list`, `borrowing_and_bookings` and `add_waitlist` (PR #5). After a merge that adds a migration, check the Render logs for `All migrations have been successfully applied`. For example, the PR #5 deploy (6 Dec, 14:50) logged `Applying migration 20261206090000_add_waitlist`, and later deploys log `No pending migrations to apply`.

## Client on Vercel

1. **Add New > Project**, import the repo, then set:

   | Setting | Value |
   |---------|-------|
   | Root directory | `client` |
   | Framework preset | Vite (build `npm run build`, output `dist`) |
   | Environment variable | `VITE_API_URL=https://library-management-api-tpi5.onrender.com` (no trailing slash) |

2. `client/vercel.json` sends every path to `index.html`, so React Router handles routes such as `/books/3` when the page is refreshed or a link is opened directly:

   ```json
   { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
   ```

`VITE_API_URL` is read at build time, so after changing it in Vercel, redeploy for the change to show.

## Checking a deployment

```bash
node scripts/smoke-test.mjs
```

The script wakes the API, then checks the main public routes, that a wrong password is refused, that CORS allows the Vercel site and blocks other sites, and that a deep link on the client loads. It needs Node 18 or newer and nothing else. Run it after each deploy and before every demo.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request into `main`:

| Job | What it does |
|-----|--------------|
| API - lint, unit tests, build | `npm ci`, `prisma generate`, `npm run lint`, `npm test`, `npm run build` |
| API - e2e tests against Postgres | starts a throwaway Postgres 16, runs `prisma migrate deploy` and the seed, then `npm run test:e2e` |
| Client - lint, build | `npm ci`, `npm run lint`, `npm run build` |

To stop a PR merging while any job fails, make all three **required status checks** on `main`: Settings > Branches > Add rule for `main` > Require status checks to pass, then pick the three jobs (they appear after the workflow has run once).

`api/DEPLOYMENT.md` and `api/TESTING.md` (Simon) describe running the API and its tests against a separate QA database; this file describes the live deployment.

## Issues hit and how they were fixed

| Issue | Fix |
|-------|-----|
| The first Render deploy was cancelled from the dashboard before it finished. | Started it again with **Manual Deploy > Deploy latest commit**. |
| `prisma.config.ts` loads `dotenv`, and it runs in production (`prisma migrate deploy` at start-up), but `dotenv` was listed as a dev dependency. | Moved `dotenv` into `dependencies`, so a production-only install still has it. |
| Without a pinned version, Render picks its own default Node release, which may differ from the Node 24 used locally and in CI (the full Jest suite needs 24.9+). | Pinned `"engines": { "node": "24.x" }` in `api/package.json`. |
| The API accepted requests from any website. | `main.ts` now reads `CORS_ORIGIN` and only allows those origins (trailing slashes are stripped, so a copied URL still matches). Without the variable, local development stays open. |
| Refreshing `/books/5` on Vercel gave a 404, because no file exists at that path. | Added the rewrite in `client/vercel.json`. |
| Prisma 7's new `prisma-client` generator wrote the client into `src/generated`, which broke the compiled `dist` build. | Switched to the `prisma-client-js` generator, which writes into `node_modules/@prisma/client`; all imports use `@prisma/client`. |
| On the Free plan the API sleeps after about 15 minutes idle, so the first request after a quiet spell takes up to a minute. | Not a bug. Run the smoke test a few minutes before a demo to wake it. |
