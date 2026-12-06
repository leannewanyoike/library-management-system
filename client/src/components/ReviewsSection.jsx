import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { errorMessage, isCanceled } from '../api/client.js'
import { createReview, deleteReview, getBookReviews, getMyReviews, updateReview } from '../client/src/api/review.js'
import { useAuth } from '../context/AuthContext.jsx'
import Pagination from './Pagination.jsx'
import ReviewForm from './ReviewForm.jsx'
import { Stars } from './StarRating.jsx'

const PAGE_SIZE = 5
const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' },
]

const formatDate = (iso) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' })

// 1-5 star bars, like an online shop: how many reviews gave each rating
function RatingSummary({ summary }) {
  if (!summary.count) return null
  return (
    <div className="flex flex-col gap-6 rounded-xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center">
      <div className="text-center sm:w-36">
        <p className="font-serif text-4xl font-semibold text-stone-900">{summary.average.toFixed(1)}</p>
        <Stars rating={summary.average} />
        <p className="mt-1 text-xs text-stone-500">
          {summary.count} {summary.count === 1 ? 'review' : 'reviews'}
        </p>
      </div>
      <ul className="flex-1 space-y-1" aria-label="Ratings breakdown">
        {[5, 4, 3, 2, 1].map((star) => {
          const n = summary.distribution[star] ?? 0
          const pct = Math.round((n / summary.count) * 100)
          return (
            <li key={star} className="flex items-center gap-2 text-xs text-stone-600">
              <span className="w-12 shrink-0">{star} star</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
              </span>
              <span className="w-16 shrink-0 text-right">
                {n} <span className="sr-only">reviews,</span>({pct}%)
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

// Delete with a second click to confirm, instead of a browser pop-up
function DeleteButton({ onDelete, label = 'Delete' }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="text-xs text-rose-700 hover:underline">
        {label}
      </button>
    )
  }
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span className="text-stone-600">Delete this review?</span>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await onDelete()
          } finally {
            setBusy(false)
            setConfirming(false)
          }
        }}
        className="font-medium text-rose-700 hover:underline disabled:opacity-60"
      >
        {busy ? 'Deleting...' : 'Yes, delete'}
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="text-stone-600 hover:underline">
        Keep
      </button>
    </span>
  )
}

function ReviewItem({ review, isMine, canModerate, onDelete }) {
  return (
    <li className={`rounded-xl border bg-white p-4 ${isMine ? 'border-emerald-300' : 'border-stone-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-stone-800">
          {review.user?.name ?? 'Reader'}
          {isMine && (
            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
              You
            </span>
          )}
        </span>
        <Stars rating={review.rating} />
      </div>
      <p className="mt-0.5 text-xs text-stone-500">{formatDate(review.createdAt)}</p>
      {review.comment && <p className="mt-2 whitespace-pre-line text-stone-700">{review.comment}</p>}
      {canModerate && !isMine && (
        <div className="mt-2">
          <DeleteButton onDelete={onDelete} label="Remove (librarian)" />
        </div>
      )}
    </li>
  )
}

/**
 * The Reviews section of a book page: rating summary, the logged-in user's own
 * review (write, edit or delete it) and every review, sortable and paginated.
 */
function ReviewsSection({ bookId }) {
  const { isAuthenticated, userId, role } = useAuth()
  const location = useLocation()
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState('newest')
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: null, data: [], meta: null, summary: null, error: null })
  const [mine, setMine] = useState({ key: null, review: null })
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState(null)
  const [actionError, setActionError] = useState(null)

  const requestKey = `${bookId}:${page}:${sort}:${reloadKey}`
  const loading = result.key !== requestKey
  const reload = () => setReloadKey((k) => k + 1)

  // The page of reviews and the rating summary
  useEffect(() => {
    const controller = new AbortController()
    getBookReviews(bookId, { page, limit: PAGE_SIZE, sort }, controller.signal)
      .then((body) => setResult({ key: requestKey, ...body, error: null }))
      .catch((err) => {
        if (!isCanceled(err)) {
          setResult({ key: requestKey, data: [], meta: null, summary: null, error: errorMessage(err) })
        }
      })
    return () => controller.abort()
  }, [bookId, page, sort, requestKey])

  // The logged-in user's own review of this book, wherever it falls in the list
  useEffect(() => {
    if (!isAuthenticated) return
    const controller = new AbortController()
    getMyReviews(controller.signal)
      .then((reviews) =>
        setMine({ key: requestKey, review: reviews.find((r) => r.bookId === Number(bookId)) ?? null }),
      )
      .catch((err) => {
        if (!isCanceled(err)) setMine({ key: requestKey, review: null })
      })
    return () => controller.abort()
  }, [isAuthenticated, bookId, requestKey])

  const myReview = isAuthenticated ? mine.review : null
  const isMine = (r) => isAuthenticated && Number(r.userId) === Number(userId)

  const afterChange = (message) => {
    setNotice(message)
    setActionError(null)
    setEditing(false)
    reload()
  }

  const remove = async (id, message) => {
    setNotice(null)
    setActionError(null)
    try {
      await deleteReview(id)
      // Step back a page if this was the last review on it
      if (result.data.length === 1 && page > 1) setPage((p) => p - 1)
      afterChange(message)
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  return (
    <section aria-labelledby="reviews-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="reviews-heading" className="font-serif text-2xl font-semibold text-stone-900">
          Reviews
        </h2>
        {result.summary?.count > 1 && (
          <label className="flex items-center gap-2 text-sm text-stone-600">
            Sort by
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value)
                setPage(1)
              }}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-800 shadow-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {result.summary && <RatingSummary summary={result.summary} />}

      <div aria-live="polite">
        {notice && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{notice}</p>}
        {actionError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {actionError}
          </p>
        )}
      </div>

      {/* Write, edit or delete your own review */}
      {!isAuthenticated && (
        <p className="text-sm text-stone-600">
          <Link to="/login" state={{ from: location }} className="font-medium text-emerald-800 hover:underline">
            Log in
          </Link>{' '}
          to write a review.
        </p>
      )}

      {isAuthenticated && mine.key === requestKey && !myReview && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-stone-800">Write a review</h3>
          <ReviewForm
            onSubmit={async (values) => {
              await createReview(bookId, values)
              setPage(1)
              afterChange('Thanks! Your review has been posted.')
            }}
          />
        </div>
      )}

      {myReview && editing && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-stone-800">Edit your review</h3>
          <ReviewForm
            initial={myReview}
            submitLabel="Save changes"
            onCancel={() => setEditing(false)}
            onSubmit={async (values) => {
              await updateReview(myReview.id, values)
              afterChange('Your review has been updated.')
            }}
          />
        </div>
      )}

      {myReview && !editing && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50/60 px-4 py-3 text-sm">
          <span className="text-stone-700">
            You rated this book <Stars rating={myReview.rating} />
          </span>
          <button
            type="button"
            onClick={() => {
              setNotice(null)
              setEditing(true)
            }}
            className="text-xs font-medium text-emerald-800 hover:underline"
          >
            Edit
          </button>
          <DeleteButton onDelete={() => remove(myReview.id, 'Your review has been deleted.')} />
        </div>
      )}

      {/* Every review */}
      {loading && (
        <div role="status" aria-busy="true" className="space-y-3">
          <span className="sr-only">Loading reviews...</span>
          {[0, 1].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-stone-200/60" />
          ))}
        </div>
      )}

      {!loading && result.error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p>{result.error}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-3 rounded-lg bg-rose-700 px-3 py-1.5 text-white hover:bg-rose-800"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !result.error && result.data.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
          No reviews yet. {isAuthenticated ? 'Be the first to share what you thought.' : ''}
        </p>
      )}

      {!loading && !result.error && result.data.length > 0 && (
        <>
          <ul className="space-y-3">
            {result.data.map((r) => (
              <ReviewItem
                key={r.id}
                review={r}
                isMine={isMine(r)}
                canModerate={role === 'LIBRARIAN'}
                onDelete={() => remove(r.id, 'The review has been removed.')}
              />
            ))}
          </ul>
          <Pagination page={page} totalPages={result.meta?.totalPages ?? 1} onPageChange={setPage} />
        </>
      )}
    </section>
  )
}
export default ReviewsSection
