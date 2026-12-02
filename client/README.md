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
├── main.jsx               BrowserRouter wraps <App /> once
├── App.jsx                Routes: /, /books/:id, and a 404 page
├── api/client.js          shared axios instance (baseURL = VITE_API_URL) + error helper
├── pages/
│   ├── HomePage.jsx       owns search / genre / sort state ("lifting state up")
│   ├── BookDetail.jsx     reads :id with useParams() and fetches one book
│   └── NotFoundPage.jsx
└── components/
    ├── SearchBar.jsx      debounced input: reports the query 400ms after typing stops
    ├── GenreFilter.jsx    genre chips loaded from GET /genres
    ├── SortControl.jsx    sort by title or author
    ├── BookGrid.jsx       fetches GET /books whenever search/genre/sort/page change;
    │                      skeleton, error and empty states
    ├── Pagination.jsx     Previous / Next using the API's meta.totalPages
    ├── BookCard.jsx       one book in the grid, links to /books/:id
    └── BookCover.jsx      Open Library cover by ISBN, with a styled fallback
```

## How the pieces talk

`HomePage` holds `search`, `genreId`, `sort` and `page` in `useState`. `SearchBar`, `GenreFilter` and
`SortControl` report changes upward through callback props (`onSearch`, `onChange`), and
`BookGrid` receives the current values as props. `BookGrid`'s `useEffect` lists them in its
dependency array, so any change refetches the books. Each fetch gets an `AbortController`, so
an older, slower response can never overwrite newer results.
