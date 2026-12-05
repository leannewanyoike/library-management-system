import { useEffect, useState } from 'react'
import { api, errorMessage, isCanceled } from '../api/client.js'
import BookCard from './BookCard.jsx'
import Pagination from './Pagination.jsx'

export const PAGE_SIZE = 12

// Skeleton placeholders shaped like real cards, shown while books load
function BookGridSkeleton() {
  return (
    <div
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
      role="status"
      aria-busy="true"
    >
      <span className="sr-only">Loading books...</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="animate-pulse rounded-xl border border-stone-200 bg-white p-3">
          <div className="aspect-[2/3] rounded-md bg-stone-200" />
          <div className="mt-3 h-4 w-3/4 rounded bg-stone-200" />
          <div className="mt-2 h-3 w-1/2 rounded bg-stone-100" />
          <div className="mt-4 flex justify-between">
            <div className="h-4 w-16 rounded-full bg-stone-100" />
            <div className="h-4 w-8 rounded bg-stone-100" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Fetches GET /books and shows the results. Re-fetches whenever a filter changes.
function BookGrid({ search, genreId, sort, page, onPageChange }) {
  const [books, setBooks] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    // If the filters change before this request finishes, abort it, so an old,
    // slow response can never overwrite newer results.
    const controller = new AbortController()
    const [sortField, order] = sort.split(':')

    // Only send the filters that are actually set
    const params = { page, limit: PAGE_SIZE, sort: sortField, order }
    if (genreId) params.genreId = genreId
    if (search) params.search = search

    setLoading(true)
    setError(null)
    api
      .get('/books', { params, signal: controller.signal })
      .then((res) => {
        // The API answers { data: [...books], meta: { total, page, limit, totalPages } }
        setBooks(res.data.data)
        setMeta(res.data.meta)
      })
      .catch((err) => {
        if (!isCanceled(err)) setError(errorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [search, genreId, sort, page, retryCount])

  // Error state
  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        <p className="font-semibold">Couldn't load books</p>
        <p className="mt-1">{error}</p>
        <button
          type="button"
          onClick={() => setRetryCount((n) => n + 1)}
          className="mt-4 rounded-lg bg-rose-700 px-3 py-1.5 text-white hover:bg-rose-800"
        >
          Try again
        </button>
      </div>
    )
  }

  // Loading state (first load): skeleton cards
  if (loading && !meta) return <BookGridSkeleton />

  // Empty state
  if (!loading && books.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
        <p className="font-serif text-lg text-stone-800">No books found</p>
        <p className="mt-1 text-sm text-stone-500">
          {search ? `Nothing matches "${search}".` : 'This genre has no books yet.'} Try another search or
          genre.
        </p>
      </div>
    )
  }

  return (
    // While a new page/filter loads, keep showing the old results, slightly faded
    <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'} aria-busy={loading}>
      <p className="mb-3 text-sm text-stone-500">
        {meta.total} {meta.total === 1 ? 'book' : 'books'}
        {search && (
          <>
            {' '}
            matching <span className="font-medium text-stone-700">"{search}"</span>
          </>
        )}
      </p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {books.map((b) => (
          // key: the book's database id, never the array index
          <BookCard key={b.id} book={b} />
        ))}
      </div>
      <Pagination page={meta.page} totalPages={meta.totalPages} onPageChange={onPageChange} />
    </div>
  )
}

export default BookGrid