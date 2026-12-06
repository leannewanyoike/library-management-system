import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api, errorMessage, isCanceled } from '../api/client.js'
import { getMyWaitlist, joinWaitlist, leaveWaitlist, MOCK } from '../api/waitlist.js'
import { useAuth } from '../context/AuthContext.jsx'

const ACTIVE = ['WAITING', 'OFFERED']
// Borrow statuses that mean the patron already has (or is about to have) this book
const OPEN_REQUEST = {
  REQUESTED: 'Requested: waiting for a librarian',
  APPROVED: 'On hold for you: collect it from the library desk',
  BORROWED: 'You have this book',
  OVERDUE: 'You have this book (overdue)',
}
const sizes = { lg: 'px-4 py-2 text-sm', sm: 'px-2.5 py-1 text-xs' }

// Shown on the book page instead of "Request to borrow" when every copy is out.
// `book.waitlistCount` and `book.availableCopies` come from GET /books/:id.
function WaitlistButton({ book, size = 'lg' }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const [entry, setEntry] = useState(null)
  const [openRequest, setOpenRequest] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [joinedDelta, setJoinedDelta] = useState(0)

  const count = (book.waitlistCount ?? (MOCK ? 3 : 0)) + joinedDelta
  const look = sizes[size] ?? sizes.lg

  // Am I already in line for this book, or do I already have it (for example
  // after accepting an offer)? Then joining would only be refused.
  useEffect(() => {
    if (!isAuthenticated) return
    const controller = new AbortController()
    Promise.all([
      getMyWaitlist(controller.signal),
      api.get('/borrow-requests/mine', { signal: controller.signal }).then((res) => res.data),
    ])
      .then(([list, requests]) => {
        setEntry(list.find((e) => e.book.id === book.id && ACTIVE.includes(e.status)) ?? null)
        setOpenRequest(requests.find((r) => r.bookId === book.id && OPEN_REQUEST[r.status]) ?? null)
      })
      .catch((err) => {
        if (!isCanceled(err)) setError(errorMessage(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoaded(true)
      })
    return () => controller.abort()
  }, [isAuthenticated, book.id])

  if (!isAuthenticated) {
    return (
      <Link
        to="/login"
        state={{ from: location }}
        className={`inline-flex items-center rounded-full border border-stone-300 bg-white font-medium text-stone-700 hover:border-emerald-700 hover:text-emerald-800 ${look}`}
      >
        All copies are out: log in to join the waitlist
      </Link>
    )
  }

  if (!loaded && !error) {
    return (
      <span role="status" className="text-sm text-stone-500">
        Checking the waitlist...
      </span>
    )
  }

  const join = async () => {
    setBusy(true)
    setError(null)
    try {
      setEntry(await joinWaitlist(book.id))
      setJoinedDelta((n) => n + 1)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    setBusy(true)
    setError(null)
    try {
      await leaveWaitlist(entry.id)
      setEntry(null)
      setJoinedDelta((n) => n - 1)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (openRequest && !entry) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-sky-50 font-medium text-sky-800 ${look}`}
      >
        ✓ {OPEN_REQUEST[openRequest.status]}
      </span>
    )
  }

  return (
    <div className="inline-flex flex-col items-start gap-2">
      {entry?.status === 'OFFERED' && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          A copy is being held for you.{' '}
          <Link to="/my-library" className="font-medium underline">
            Go to My library
          </Link>{' '}
          to accept it.
        </p>
      )}

      {entry?.status === 'WAITING' && (
        <>
          <p className="text-sm font-medium text-emerald-800">You are #{entry.position} in line</p>
          <button
            type="button"
            onClick={leave}
            disabled={busy}
            className={`rounded-full border border-stone-300 bg-white font-medium text-stone-700 hover:border-rose-400 hover:text-rose-700 disabled:opacity-60 ${look}`}
          >
            {busy ? 'Leaving...' : 'Leave waitlist'}
          </button>
        </>
      )}

      {!entry && (
        <button
          type="button"
          onClick={join}
          disabled={busy}
          className={`rounded-full bg-emerald-800 font-medium text-white hover:bg-emerald-900 disabled:opacity-60 ${look}`}
        >
          {busy ? 'Joining...' : `Join waitlist (${count} waiting)`}
        </button>
      )}

      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}

export default WaitlistButton