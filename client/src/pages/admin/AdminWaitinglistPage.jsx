import { useEffect, useState } from 'react'
import { errorMessage, isCanceled } from '../../api/client.js'
import { getAdminWaitlist, isNotAvailable } from '../../api/waitlist.js'
import StatusBadge from '../../components/StatusBadge.jsx'
import AdminNav from './AdminNav.jsx'

// Accepts either [{ book, entries: [...] }] or a flat list of entries that each carry a book,
// so a small change in the API's response shape doesn't break the page.
function toGroups(data) {
  const list = Array.isArray(data) ? data : (data?.data ?? [])
  if (list.length > 0 && list[0].entries) return list

  const byBook = new Map()
  for (const entry of list) {
    const book = entry.book ?? { id: entry.bookId, title: `Book #${entry.bookId}` }
    if (!byBook.has(book.id)) byBook.set(book.id, { book, entries: [] })
    byBook.get(book.id).entries.push(entry)
  }
  return [...byBook.values()]
}

// Librarians: who is waiting for each book, in queue order
function AdminWaitlistPage() {
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState({ key: null, groups: [], error: null, unavailable: false })

  useEffect(() => {
    const controller = new AbortController()
    getAdminWaitlist(controller.signal)
      .then((data) => setResult({ key: reloadKey, groups: toGroups(data), error: null, unavailable: false }))
      .catch((err) => {
        if (isCanceled(err)) return
        setResult({
          key: reloadKey,
          groups: [],
          error: isNotAvailable(err) ? null : errorMessage(err),
          unavailable: isNotAvailable(err),
        })
      })
    return () => controller.abort()
  }, [reloadKey])

  const loading = result.key !== reloadKey

  return (
    <div className="space-y-6">
      <AdminNav />

      {loading && (
        <div role="status" aria-busy="true" className="h-40 animate-pulse rounded-xl bg-stone-200/60">
          <span className="sr-only">Loading the waitlist...</span>
        </div>
      )}

      {!loading && result.unavailable && (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          The waitlist isn't available on this server yet.
        </p>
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

      {!loading && !result.error && !result.unavailable && result.groups.length === 0 && (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          No book has a waitlist right now.
        </p>
      )}

      {!loading &&
        result.groups.map((group) => (
          <details key={group.book.id} className="rounded-xl border border-stone-200 bg-white p-4" open>
            <summary className="cursor-pointer font-serif text-lg font-semibold text-stone-900">
              {group.book.title}{' '}
              <span className="text-sm font-normal text-stone-500">({group.entries.length} in the queue)</span>
            </summary>
            <ol className="mt-3 divide-y divide-stone-100 text-sm">
              {group.entries.map((entry, index) => (
                <li key={entry.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                  <span className="w-8 font-mono text-stone-500">#{entry.position ?? index + 1}</span>
                  <span className="flex-1">
                    <span className="font-medium text-stone-900">{entry.user?.name ?? 'Unknown patron'}</span>
                    {entry.user?.email && <span className="text-stone-500"> · {entry.user.email}</span>}
                  </span>
                  <StatusBadge status={entry.status} />
                </li>
              ))}
            </ol>
          </details>
        ))}
    </div>
  )
}

export default AdminWaitlistPage