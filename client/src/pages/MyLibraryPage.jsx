import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage, isCanceled } from '../api/client.js'
import StatusBadge from '../components/StatusBadge.jsx'
import WaitlistSection from '../components/WaitlistSection.jsx'
import { formatDate, formatDay, formatMoney, localDate } from '../lib/format.js'
import MyReviewsSection from '../components/MyReviewsSection.jsx'

// The patron's own borrow requests and study space bookings
function MyLibraryPage() {
  const [requests, setRequests] = useState(null)
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback((signal) => {
    Promise.all([api.get('/borrow-requests/mine', { signal }), api.get('/bookings/mine', { signal })])
      .then(([r, b]) => {
        setRequests(r.data)
        setBookings(b.data)
      })
      .catch((err) => {
        if (!isCanceled(err)) setError(errorMessage(err))
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const act = async (key, call) => {
    setBusyId(key)
    try {
      await call()
      load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  if (error) {
    return (
      <p role="alert" className="rounded-xl bg-rose-50 p-6 text-sm text-rose-800">
        {error}
      </p>
    )
  }
  if (!requests || !bookings) {
    return (
      <div role="status" aria-busy="true" className="h-40 animate-pulse rounded-xl bg-stone-200/60">
        <span className="sr-only">Loading your library...</span>
      </div>
    )
  }

  const today = localDate()
  const upcoming = bookings.filter((b) => b.status === 'CONFIRMED' && b.date.slice(0, 10) >= today)
  const otherBookings = bookings.filter((b) => !upcoming.includes(b))
  const totalFines = requests.reduce((sum, r) => sum + (r.fineAmount || 0) + (r.accruedFine || 0), 0)

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-900">My library</h1>
        <p className="mt-1 text-stone-500">Your borrow requests, study space bookings and reviews.</p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">Borrowed books</h2>
          {totalFines > 0 && (
            <p className="text-sm text-rose-700">
              Fines: <span className="font-semibold">{formatMoney(totalFines)}</span>
            </p>
          )}
        </div>
        {requests.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
            No borrow requests yet. Request books from your{' '}
            <Link to="/reading-list" className="text-emerald-800 underline">
              reading list
            </Link>{' '}
            or any book's page.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Book</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Requested</th>
                  <th className="px-4 py-2.5 font-medium">Due</th>
                  <th className="px-4 py-2.5 font-medium">Fine</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-900">{r.bookTitle}</p>
                      <p className="text-xs text-stone-500">{r.bookAuthor}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} overdue={r.isOverdue} />
                    </td>
                    <td className="px-4 py-3 text-stone-600">{formatDate(r.requestDate)}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {r.status === 'RETURNED'
                        ? `Returned ${formatDate(r.returnDate)}`
                        : formatDate(r.dueDate)}
                    </td>
                    <td className="px-4 py-3">
                      {r.fineAmount > 0 ? (
                        <span className="text-rose-700">{formatMoney(r.fineAmount)}</span>
                      ) : r.accruedFine > 0 ? (
                        <span className="text-rose-700" title="Grows each day until the book is returned">
                          {formatMoney(r.accruedFine)} so far
                        </span>
                      ) : (
                        <span className="text-stone-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(r.status === 'REQUESTED' || r.status === 'APPROVED') && (
                        <button
                          type="button"
                          disabled={busyId === `r${r.id}`}
                          onClick={() => act(`r${r.id}`, () => api.patch(`/borrow-requests/${r.id}/cancel`))}
                          className="text-xs text-stone-500 hover:text-rose-700 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-semibold text-stone-900">Study space bookings</h2>
          <Link to="/book-space" className="text-sm text-emerald-800 hover:underline">
            Book a space
          </Link>
        </div>
        {bookings.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 bg-white p-6 text-sm text-stone-500">
            No bookings yet.
          </p>
        ) : (
          <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white">
            {[...upcoming, ...otherBookings].map((b) => {
              const isUpcoming = upcoming.includes(b)
              return (
                <li
                  key={b.id}
                  className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm ${isUpcoming ? '' : 'opacity-60'}`}
                >
                  <span className="w-28 font-medium text-stone-900">{formatDay(b.date)}</span>
                  <span className="w-28 font-mono text-stone-700">
                    {b.startTime}-{b.endTime}
                  </span>
                  <span className="flex-1 text-stone-700">
                    {b.space.name}
                    {b.purpose && <span className="text-stone-400"> · {b.purpose}</span>}
                  </span>
                  <StatusBadge status={b.status} />
                  {isUpcoming && (
                    <button
                      type="button"
                      disabled={busyId === `b${b.id}`}
                      onClick={() => act(`b${b.id}`, () => api.patch(`/bookings/${b.id}/cancel`))}
                      className="text-xs text-stone-500 hover:text-rose-700 disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <WaitlistSection onChange={() => load()} />
      <MyReviewsSection />
    </div>
  )
}

export default MyLibraryPage
