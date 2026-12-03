import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage, isCanceled } from '../api/client.js'
import BorrowButton from '../components/BorrowButton.jsx'
import BookCover from '../components/BookCover.jsx'
import { useReadingList } from '../context/ReadingListContext.jsx'
import { READING_STATUSES } from '../context/ReadingListContext.jsx'

function ReadingListPage() {
  const { readingList, removeBook, updateStatus, clearList, isSynced } = useReadingList()
  const [confirmingClear, setConfirmingClear] = useState(false)
  const [filter, setFilter] = useState('ALL')
  // bookId -> status of the user's open borrow request for it (logged-in users only)
  const [openRequests, setOpenRequests] = useState({})
  const [bulk, setBulk] = useState({ status: 'idle', message: null })

  const loadOpenRequests = useCallback(
    (signal) => {
      if (!isSynced) return
      api
        .get('/borrow-requests/mine', { signal })
        .then((res) => {
          const open = {}
          for (const r of res.data) {
            if (['REQUESTED', 'APPROVED', 'BORROWED', 'OVERDUE'].includes(r.status) && r.bookId) {
              open[r.bookId] = r.status
            }
          }
          setOpenRequests(open)
        })
        .catch((err) => {
          if (!isCanceled(err)) console.error(err)
        })
    },
    [isSynced],
  )

  useEffect(() => {
    const controller = new AbortController()
    loadOpenRequests(controller.signal)
    return () => controller.abort()
  }, [loadOpenRequests])

  const requestable = readingList.filter((b) => !openRequests[b.id])

  // POST /borrow-requests once for every book on the list that isn't already requested
  const requestAll = async () => {
    setBulk({ status: 'sending', message: null })
    const results = await Promise.allSettled(
      requestable.map((b) => api.post('/borrow-requests', { bookId: b.id })),
    )
    const failed = results.filter((r) => r.status === 'rejected')
    setBulk({
      status: 'idle',
      message: failed.length
        ? `${results.length - failed.length} requested, ${failed.length} failed: ${errorMessage(failed[0].reason)}`
        : `Requested ${results.length} ${results.length === 1 ? 'book' : 'books'}. A librarian will review ${results.length === 1 ? 'it' : 'them'} soon.`,
    })
    loadOpenRequests()
  }

  const counts = Object.keys(READING_STATUSES).reduce(
    (acc, key) => ({ ...acc, [key]: readingList.filter((b) => b.status === key).length }),
    {},
  )
  const shown = filter === 'ALL' ? readingList : readingList.filter((b) => b.status === filter)

  if (readingList.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="font-serif text-3xl font-semibold text-stone-900">Your reading list is empty</h1>
        <p className="mt-2 text-stone-500">
          Tap <span className="font-medium text-stone-700">+ Reading list</span> on any book to save it here.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white hover:bg-emerald-900"
        >
          Browse books
        </Link>
      </div>
    )
  }

  const tab = (active) =>
    `rounded-full px-3 py-1.5 text-sm transition ${
      active ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200'
    }`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-900">My reading list</h1>
          <p className="mt-1 text-stone-500">
            {readingList.length} {readingList.length === 1 ? 'book' : 'books'} ·{' '}
            {isSynced ? 'saved to your account' : 'saved in this browser (log in to keep it on your account)'}
          </p>
        </div>
        {confirmingClear ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-stone-600">Remove all books?</span>
            <button
              type="button"
              onClick={() => {
                clearList()
                setConfirmingClear(false)
              }}
              className="rounded-lg bg-rose-700 px-3 py-1.5 text-white hover:bg-rose-800"
            >
              Yes, clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingClear(true)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 hover:border-rose-400 hover:text-rose-700"
          >
            Clear list
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
        <button type="button" className={tab(filter === 'ALL')} onClick={() => setFilter('ALL')}>
          All {readingList.length}
        </button>
        {Object.entries(READING_STATUSES).map(([key, label]) => (
          <button key={key} type="button" className={tab(filter === key)} onClick={() => setFilter(key)}>
            {label} {counts[key]}
          </button>
        ))}
      </div>

      {isSynced && readingList.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-sm">
          <p className="flex-1 text-stone-700">
            {requestable.length
              ? `Ready to read? Ask the library for ${requestable.length === readingList.length ? 'these books' : `the ${requestable.length} not yet requested`}.`
              : 'Every book on your list has an open borrow request.'}
          </p>
          {requestable.length > 0 && (
            <button
              type="button"
              onClick={requestAll}
              disabled={bulk.status === 'sending'}
              className="rounded-lg bg-emerald-800 px-3 py-1.5 font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              {bulk.status === 'sending'
                ? 'Requesting...'
                : `Request ${requestable.length === 1 ? 'it' : `all ${requestable.length}`} to borrow`}
            </button>
          )}
          {bulk.message && (
            <p role="status" className="w-full text-emerald-900">
              {bulk.message}
            </p>
          )}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          No books with this status.
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {shown.map((book) => (
            <li key={book.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <Link to={`/books/${book.id}`} className="shrink-0">
                <BookCover book={book} size="S" className="aspect-[2/3] w-14" />
              </Link>
              <div className="min-w-[10rem] flex-1">
                <Link
                  to={`/books/${book.id}`}
                  className="font-serif text-base font-semibold text-stone-900 hover:text-emerald-800"
                >
                  {book.title}
                </Link>
                <p className="text-sm text-stone-600">{book.author}</p>
                {book.genreName && <p className="mt-0.5 text-xs text-stone-400">{book.genreName}</p>}
              </div>
              <div className="ml-auto flex items-center gap-2">
                {isSynced && (
                  <BorrowButton
                    bookId={book.id}
                    openStatus={openRequests[book.id]}
                    onRequested={() => setOpenRequests((o) => ({ ...o, [book.id]: 'REQUESTED' }))}
                  />
                )}
                <label className="sr-only" htmlFor={`status-${book.id}`}>
                  Status for {book.title}
                </label>
                <select
                  id={`status-${book.id}`}
                  value={book.status}
                  onChange={(e) => updateStatus(book.id, e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-800 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
                >
                  {Object.entries(READING_STATUSES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removeBook(book.id)}
                  aria-label={`Remove ${book.title} from reading list`}
                  className="rounded-lg p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ReadingListPage
