# Library Catalog - React client

Vite + React + Tailwind CSS front end for the NestJS API in `../api`.

## Run it

```bash
# 1. Start the API - it listens on http://localhost:3000
cd api
npm run start:dev

# 2. In a second terminal, start the client
cd client
npm install
npm run dev        # http://localhost:5173
```

`client/.env` must contain `VITE_API_URL=http://localhost:3000`. It holds no secrets, so it is committed.

## What's where

```
src/
├── main.jsx                 BrowserRouter > AuthProvider > <App />
├── App.jsx                  wraps every route in <ReadingListProvider>; /book-space is protected
├── api/client.js            axios instance (baseURL = VITE_API_URL), setAuthToken(), error helper
├── context/
│   ├── AuthContext.jsx      JWT in localStorage, saveSession/logout, GET /users/profile on reload
│   └── ReadingListContext.jsx  useReducer (ADD_BOOK / REMOVE_BOOK / UPDATE_STATUS / CLEAR_LIST / LOAD_LIST),
│                            saved to localStorage, synced to /reading-list when logged in
├── data/spaces.js           hardcoded study spaces + opening hours (API next week)
├── pages/
│   ├── HomePage.jsx         search / genre / sort / page state ("lifting state up")
│   ├── BookDetail.jsx       useParams() + GET /books/:id
│   ├── ReadingListPage.jsx  change status, remove, clear, filter by status
│   ├── LoginPage.jsx        controlled form -> POST /auth/login -> store JWT
│   ├── RegisterPage.jsx     controlled form with live validation -> POST /auth/register -> store JWT
│   ├── SpaceBookingPage.jsx controlled form: space dropdown, date, startTime, endTime
│   └── NotFoundPage.jsx
└── components/
    ├── Navbar.jsx           links, reading-list count (from ReadingListContext), login state
    ├── ProtectedRoute.jsx   no token -> <Navigate to="/login">, otherwise renders its children
    ├── MergeNotice.jsx      "your saved books are now on your account" after login
    ├── ReadingListButton.jsx  add/remove toggle on cards and the detail page
    ├── SearchBar.jsx / GenreFilter.jsx / SortControl.jsx / Pagination.jsx
    ├── BookGrid.jsx / BookCard.jsx / BookCover.jsx
    └── FormField.jsx / AuthCard.jsx   shared form layout
```

## Routes

| Path | Page | Access |
|------|------|--------|
| `/` | Catalog: search, genre filter, sort, pages | Everyone |
| `/books/:id` | Book details + add to reading list | Everyone |
| `/reading-list` | Reading list | Everyone (guests: this browser only) |
| `/login`, `/register` | Auth forms | Everyone |
| `/book-space` | Study space booking form | Logged-in users |

## How the reading list works

- **Guests:** the list lives in `localStorage` (`library.readingList`), so it survives a refresh.
- **Logging in (or registering):** the guest list is sent to `POST /reading-list/merge`. Books
  already on the account keep their saved status, new ones are added, and the guest copy is deleted.
  From then on the account's list is shown.
- **Logged in:** every change updates the screen immediately and is sent to the API in the background
  (`POST`, `PATCH`, `DELETE /reading-list`). If a call fails, the list is reloaded from the server.
  A cached copy per user is kept in `localStorage`, so the badge is right straight after a reload.
- **Logging out:** the cached copy is removed and the reading list goes back to an empty guest list.

## Auth

`LoginPage` and `RegisterPage` post to the API and pass the returned `accessToken` to
`saveSession()`, which saves it in `localStorage` and sets `Authorization: Bearer <token>` on every
axios request. On reload the token is restored and `GET /users/profile` fetches the user's name.
A 401 from the API logs the user out. `ProtectedRoute` only improves the UI: the API's
`JwtAuthGuard` is what actually protects data.
