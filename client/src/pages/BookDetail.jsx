import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, errorMessage, isCanceled } from '../api/client.js'
import BookCover from '../components/BookCover.jsx'
import BorrowButton from '../components/BorrowButton.jsx'
import ReadingListButton from '../components/ReadingListButton.jsx'
import WaitlistButton from '../components/WaitlistButton.jsx'
import { hasNoCopies } from '../api/waitlist.js'

function Stars({ rating }) {
  return (
    <span className="text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(rating)}
      <span className="text-stone-300">{'★'.repeat(5 - rating)}</span>
    </span>
  )
}

function BookDetail() {
  // :id from the route path /books/:id
  const { id } = useParams()
  const [book, setBook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setNotFound(false)

    // GET /books/:id -> the book with its genre and reviews
    api
      .get(`/books/${id}`, { signal: controller.signal })
      .then((res) => setBook(res.data))
      .catch((err) => {
        if (isCanceled(err)) return
        // The API answers 404 for an unknown id and 400 for a non-numeric one
        if (err.response?.status === 404 || err.response?.status === 400) setNotFound(true)
        else setError(errorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [id, retryCount]) // re-fetch if the user navigates to another book, or presses Try again

  const backLink = (
    <Link to="/" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-emerald-800">
      <span aria-hidden="true">←</span> Back to catalog
    </Link>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        {backLink}
        <div role="status" aria-busy="true" className="flex animate-pulse flex-col gap-8 sm:flex-row">
          <span className="sr-only">Loading book...</span>
          <div className="aspect-[2/3] w-48 rounded-md bg-stone-200" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-2/3 rounded bg-stone-200" />
            <div className="h-4 w-1/3 rounded bg-stone-100" />
          </div>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="space-y-6">
        {backLink}
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <p className="font-serif text-xl text-stone-800">Book not found</p>
          <p className="mt-1 text-sm text-stone-500">There's no book with id "{id}" in the catalog.</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        {backLink}
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRetryCount((n) => n + 1)}
            className="mt-4 rounded-lg bg-rose-700 px-3 py-1.5 text-white hover:bg-rose-800"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  const reviews = book.reviews ?? []
  const average = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null

  return (
    <article className="space-y-8">
      {backLink}

      <div className="flex flex-col gap-8 sm:flex-row">
        <BookCover book={book} size="L" className="aspect-[2/3] w-48 shrink-0 self-start" />

        <div className="flex-1">
          {book.genre && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
              {book.genre.name}
            </span>
          )}
          <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight tracking-tight text-stone-900">
            {book.title}
          </h1>
          <p className="mt-2 text-lg text-stone-600">by {book.author}</p>
          <div className="mt-4 flex flex-wrap items-start gap-2">
            <ReadingListButton book={book} size="lg" />
            {hasNoCopies(book) ? (
              <WaitlistButton book={book} />
            ) : (
              <BorrowButton bookId={book.id} size="lg" />
            )}
          </div>

          {average && (
            <p className="mt-3 text-sm text-stone-600">
              <Stars rating={Math.round(average)} /> {average} · {reviews.length}{' '}
              {reviews.length === 1 ? 'review' : 'reviews'}
            </p>
          )}

          <dl className="mt-6 grid max-w-md grid-cols-2 gap-x-6 gap-y-3 rounded-xl border border-stone-200 bg-white p-4 text-sm">
            <dt className="text-stone-500">Published</dt>
            <dd className="text-stone-800">{book.publishedYear ?? 'Unknown'}</dd>
            <dt className="text-stone-500">ISBN</dt>
            <dd className="font-mono text-stone-800">{book.isbn ?? '-'}</dd>
            {book.totalCopies != null && (
              <>
                <dt className="text-stone-500">Copies</dt>
                <dd className="text-stone-800">
                  {book.availableCopies != null
                    ? `${book.availableCopies} of ${book.totalCopies} available`
                    : book.totalCopies}
                </dd>
              </>
            )}
          </dl>
        </div>
      </div>

      <section>
        <h2 className="font-serif text-2xl font-semibold text-stone-900">Reviews</h2>
        {reviews.length === 0 ? (
          <p className="mt-3 text-sm text-stone-500">No reviews yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-stone-200 bg-white p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-stone-800">{r.user?.name ?? 'Reader'}</span>
                  <Stars rating={r.rating} />
                </div>
                {r.comment && <p className="mt-2 text-stone-600">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  )
}

export default BookDetail