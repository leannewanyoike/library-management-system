import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage, isCanceled } from '../api/client.js'
import { getMyReviews } from '../api/reviews.js'
import { Stars } from './StarRating.jsx'

// "My reviews" on the My library page. Editing happens on each book's page.
function MyReviewsSection() {
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: null, reviews: [], error: null })
  const loading = result.key !== reloadKey

  useEffect(() => {
    const controller = new AbortController()
    getMyReviews(controller.signal)
      .then((reviews) => setResult({ key: reloadKey, reviews, error: null }))
      .catch((err) => {
        if (!isCanceled(err)) setResult({ key: reloadKey, reviews: [], error: errorMessage(err) })
      })
    return () => controller.abort()
  }, [reloadKey])

  return (
    <section className="space-y-3" aria-labelledby="my-reviews-heading">
      <h2 id="my-reviews-heading" className="font-serif text-2xl font-semibold text-stone-900">
        My reviews
      </h2>

      {loading && (
        <div role="status" aria-busy="true" className="h-20 animate-pulse rounded-xl bg-stone-200/60">
          <span className="sr-only">Loading your reviews...</span>
        </div>
      )}

      {!loading && result.error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p>{result.error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-3 rounded-lg bg-rose-700 px-3 py-1.5 text-white hover:bg-rose-800"
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !result.error && result.reviews.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
          You haven't reviewed any books yet. Open a book from the{' '}
          <Link to="/" className="font-medium text-emerald-800 hover:underline">
            catalog
          </Link>{' '}
          to rate it.
        </p>
      )}

      {!loading && !result.error && result.reviews.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {result.reviews.map((r) => (
            <li key={r.id} className="rounded-xl border border-stone-200 bg-white p-4">
              <Link to={`/books/${r.book.id}`} className="font-serif font-semibold text-stone-900 hover:underline">
                {r.book.title}
              </Link>
              <p className="text-xs text-stone-500">by {r.book.author}</p>
              <Stars rating={r.rating} className="mt-2 block" />
              {r.comment && <p className="mt-1 line-clamp-3 text-sm text-stone-700">{r.comment}</p>}
              <Link
                to={`/books/${r.book.id}#reviews-heading`}
                className="mt-2 inline-block text-xs font-medium text-emerald-800 hover:underline"
              >
                Edit or delete
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default MyReviewsSection
