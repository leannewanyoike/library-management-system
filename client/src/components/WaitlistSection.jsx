import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage, isCanceled } from '../api/client.js'
import { acceptOffer, declineOffer, getMyWaitlist, isNotAvailable, leaveWaitlist } from '../api/waitlist.js'
import StatusBadge from './StatusBadge.jsx'

const formatExpiry = (iso) =>
  new Date(iso).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })

// The "Waitlist" section of the My library page. Offers are highlighted, because
// the patron has a limited time to accept.
// `onChange` runs after the patron accepts, declines or leaves, so the page can
// reload anything that changed with it (accepting creates a borrow request).
function WaitlistSection({ onChange }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: null, entries: [], error: null, unavailable: false })
  const [message, setMessage] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getMyWaitlist(controller.signal)
      .then((entries) => setResult({ key: reloadKey, entries, error: null, unavailable: false }))
      .catch((err) => {
        if (isCanceled(err)) return
        setResult({
          key: reloadKey,
          entries: [],
          error: isNotAvailable(err) ? null : errorMessage(err),
          unavailable: isNotAvailable(err),
        })
      })
    return () => controller.abort()
  }, [reloadKey])

  const loading = result.key !== reloadKey

  // The waitlist API isn't deployed yet: show nothing instead of an error
  if (result.unavailable) return null

  const run = async (entryId, action, successMessage) => {
    setBusyId(entryId)
    setActionError(null)
    setMessage(null)
    try {
      await action(entryId)
      setMessage(successMessage)
      setReloadKey((k) => k + 1)
      onChange?.()
    } catch (err) {
      setActionError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  const offers = result.entries.filter((e) => e.status === 'OFFERED')
  const waiting = result.entries.filter((e) => e.status === 'WAITING')
  const recent = result.entries.filter((e) => !['OFFERED', 'WAITING'].includes(e.status))

  return (
    <section className="space-y-3" aria-labelledby="waitlist-heading">
      <h2 id="waitlist-heading" className="font-serif text-2xl font-semibold text-stone-900">
        Waitlist
      </h2>

      <div aria-live="polite">
        {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</p>}
        {actionError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {actionError}
          </p>
        )}
      </div>

      {loading && (
        <div role="status" aria-busy="true" className="h-24 animate-pulse rounded-xl bg-stone-200/60">
          <span className="sr-only">Loading your waitlist...</span>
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

      {!loading && !result.error && offers.length === 0 && waiting.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
          Your waitlist is empty. When every copy of a book is out, join its waitlist from the book's page.
        </p>
      )}

      {!loading &&
        !result.error &&
        offers.map((entry) => {
          const expired = new Date(entry.offerExpiresAt) < new Date()
          return (
            <article key={entry.id} className="rounded-xl border-2 border-amber-400 bg-amber-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-amber-800">A copy is waiting for you</p>
              <h3 className="mt-1 font-serif text-lg font-semibold text-stone-900">
                <Link to={`/books/${entry.book.id}`} className="hover:underline">
                  {entry.book.title}
                </Link>
              </h3>
              <p className="text-sm text-stone-700">
                {expired
                  ? 'This offer has expired.'
                  : `Held for you until ${formatExpiry(entry.offerExpiresAt)}.`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={expired || busyId === entry.id}
                  onClick={() =>
                    run(entry.id, acceptOffer, 'Offer accepted. Your copy is set aside: collect it from the library desk.')
                  }
                  className="rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white hover:bg-emerald-900 disabled:opacity-60"
                >
                  Accept
                </button>
                <button
                  type="button"
                  disabled={busyId === entry.id}
                  onClick={() => run(entry.id, declineOffer, 'Offer declined.')}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm text-stone-700 hover:border-rose-400 hover:text-rose-700 disabled:opacity-60"
                >
                  Decline
                </button>
              </div>
            </article>
          )
        })}

      {!loading && !result.error && waiting.length > 0 && (
        <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
          {waiting.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="flex-1">
                <Link to={`/books/${entry.book.id}`} className="font-medium text-stone-900 hover:underline">
                  {entry.book.title}
                </Link>
                <span className="text-stone-500"> · #{entry.position} in line</span>
              </span>
              <button
                type="button"
                disabled={busyId === entry.id}
                onClick={() => run(entry.id, leaveWaitlist, 'You left the waitlist.')}
                className="text-xs text-stone-500 hover:text-rose-700 disabled:opacity-50"
              >
                Leave
              </button>
            </li>
          ))}
        </ul>
      )}

      {!loading && !result.error && recent.length > 0 && (
        <details className="text-sm text-stone-600">
          <summary className="cursor-pointer select-none font-medium text-emerald-800 hover:underline">
            Show recent waitlist activity ({recent.length})
          </summary>
          <ul className="mt-2 space-y-1">
            {recent.map((entry) => (
              <li key={entry.id} className="flex items-center gap-2">
                {entry.book.title} <StatusBadge status={entry.status} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

export default WaitlistSection