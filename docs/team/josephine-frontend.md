# Kit: Josephine, Frontend Lead

You own the waitlist UI and the polish of every page. UI/UX is **10%** of the grade, and your screenshots go into the README (part of the 50% for documentation).

## Get running

```bash
git checkout main && git pull
git checkout -b feature/waitlist-ui
cd client && npm install
npm run dev            # http://localhost:5173, uses VITE_API_URL from client/.env
```

Run the API locally too (see the README), or point `client/.env` at the live API while the backend isn't ready.

## Tasks (one small PR each)

- [ ] **`feature/waitlist-ui`** (Day 3, against `docs/waitlist-spec.md`):
  - `components/WaitlistButton.jsx`: shown on the book detail page instead of `BorrowButton` when `availableCopies === 0`. States: join, "You are #N in line" + Leave, offered.
  - A **Waitlist** section on `MyLibraryPage.jsx`, with Accept / Decline for an `OFFERED` entry and the time it expires.
  - A dot on **My library** in `Navbar.jsx` when there is an offer.
  - `pages/admin/AdminWaitlistPage.jsx` + a tab in `AdminNav.jsx` + the route in `App.jsx` under `/admin/*`.
  - Until the API is merged, mock the responses in a small `api/waitlist.js` so you are not blocked.
- [ ] **`fix/ui-polish`** (Days 4–5): go through every page on a phone width (375 px) and a desktop width:
  - consistent buttons, spacing and headings across pages
  - loading, empty and error states everywhere (e.g. "Your waitlist is empty")
  - labels on every input, visible focus rings, enough colour contrast, `alt` on covers
  - fix the two `react(set-state-in-effect)` lint warnings in `BookGrid.jsx` and `BookDetail.jsx`
- [ ] **`docs/screenshots`** (Day 6): screenshots of the live site in `docs/screenshots/` (catalog, book detail, reading list, my library with a waitlist offer, booking form, an admin page, one phone-width view). Give the file names to Emmanuel for the README.

## Done means

- `npm run lint` and `npm run build` pass, and the CI check `Client - lint, build` is green on your PR.
- Every new view works when logged out, as a patron and as a librarian.

Commit from your own GitHub account and write your own entry in `CONTRIBUTIONS.md`.
