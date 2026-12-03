import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage, isCanceled } from '../../api/client.js'
import StatusBadge from '../../components/StatusBadge.jsx'
import { formatDate, formatMoney, localDate } from '../../lib/format.js'
import AdminNav from './AdminNav.jsx'

const FILTERS = ['ALL', 'REQUESTED', 'APPROVED', 'BORROWED', 'OVERDUE', 'RETURNED', 'CANCELLED']

// Which buttons a librarian sees for each status (the API enforces the same rules)
function actionsFor(r) {
  switch (r.status) {
    case 'REQUESTED':
      return [
        { label: 'Approve', to: 'APPROVED', primary: true },
        { label: 'Reject', to: 'CANCELLED' },
      ]
    case 'APPROVED':
      return [
        { label: 'Hand out', to: 'BORROWED', primary: true, needsDueDate: true },
        { label: 'Cancel', to: 'CANCELLED' },
      ]
    case 'BORROWED':
      return [
        { label: 'Mark returned', to: 'RETURNED', primary: true },
        ...(r.isOverdue ? [{ label: 'Mark overdue', to: 'OVERDUE' }] : []),
      ]
    case 'OVERDUE':
      return [{ label: 'Mark returned', to: 'RETURNED', primary: true }]
    default:
      return []
  }
}

function AdminBorrowRequestsPage() {
  const [filter, setFilter] = useState('REQUESTED')
  const [all, setAll] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [dueDates, setDueDates] = useState({}) // request id -> chosen due date

  // Load everything once and filter in the browser, so the tab counts are always right
  const load = useCallback((signal) => {
    api
      .get('/admin/borrow-requests', { signal })
      .then((res) => setAll(res.data))
      .catch((err) => {
        if (!isCanceled(err)) setError(errorMessage(err))
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const statusOf = (r) => (r.status === 'BORROWED' && r.isOverdue ? 'OVERDUE' : r.status)
  const count = (f) => (all ?? []).filter((r) => f === 'ALL' || statusOf(r) === f).length
  const shown = (all ?? []).filter((r) => filter === 'ALL' || statusOf(r) === filter)

  const update = async (r, action) => {
    setBusyId(r.id)
    setNotice(null)
    try {
      const body = { status: action.to }
      if (action.needsDueDate && dueDates[r.id]) body.dueDate = dueDates[r.id]
      const res = await api.patch(`/admin/borrow-requests/${r.id}`, body)
      const u = res.data
      setNotice({
        type: 'ok',
        text:
          u.status === 'RETURNED'
            ? `"${u.bookTitle}" returned. ${u.fineAmount > 0 ? `Fine: ${formatMoney(u.fineAmount)} (calculated by the server).` : 'No fine - returned on time.'}`
            : u.status === 'BORROWED'
              ? `"${u.bookTitle}" handed to ${u.user.name}, due ${formatDate(u.dueDate)}.`
              : `"${u.bookTitle}" is now ${u.status.toLowerCase()}.`,
      })
      load()
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminNav />

      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-full px-3 py-1.5 text-sm transition ${filter === f ? 'bg-emerald-800 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-emerald-700'}`}
          >
            {f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()}{' '}
            <span className="opacity-70">{count(f)}</span>
          </button>
        ))}
      </div>

      {notice && (
        <p
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`rounded-lg px-4 py-2.5 text-sm ${notice.type === 'error' ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-900'}`}
        >
          {notice.text}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!all ? (
        <div className="h-40 animate-pulse rounded-xl bg-stone-200/60" aria-busy="true" />
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          Nothing here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Book</th>
                <th className="px-4 py-2.5 font-medium">Patron</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Requested</th>
                <th className="px-4 py-2.5 font-medium">Due / returned</th>
                <th className="px-4 py-2.5 font-medium">Fine</th>
                <th className="px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {shown.map((r) => (
                <tr key={r.id} data-testid={`request-${r.id}`} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900">{r.bookTitle}</p>
                    <p className="text-xs text-stone-500">{r.bookAuthor}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-stone-800">{r.user.name}</p>
                    <p className="text-xs text-stone-500">{r.user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} overdue={r.isOverdue} />
                  </td>
                  <td className="px-4 py-3 text-stone-600">{formatDate(r.requestDate)}</td>
                  <td className="px-4 py-3 text-stone-600">
                    {r.returnDate ? `Returned ${formatDate(r.returnDate)}` : formatDate(r.dueDate)}
                  </td>
                  <td className="px-4 py-3">
                    {r.fineAmount > 0 ? (
                      <span className="text-rose-700">{formatMoney(r.fineAmount)}</span>
                    ) : r.accruedFine > 0 ? (
                      <span className="text-rose-700">{formatMoney(r.accruedFine)} so far</span>
                    ) : (
                      <span className="text-stone-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {actionsFor(r).map((a) => (
                        <span key={a.to} className="inline-flex items-center gap-2">
                          {a.needsDueDate && (
                            <label className="flex items-center gap-1 text-xs text-stone-500">
                              Due
                              <input
                                type="date"
                                min={localDate(1)}
                                value={dueDates[r.id] ?? localDate(14)}
                                onChange={(e) => setDueDates({ ...dueDates, [r.id]: e.target.value })}
                                className="rounded border border-stone-300 px-1.5 py-1 text-xs"
                                aria-label={`Due date for ${r.bookTitle}`}
                              />
                            </label>
                          )}
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => update(r, a)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-medium disabled:opacity-50 ${a.primary ? 'bg-emerald-800 text-white hover:bg-emerald-900' : 'border border-stone-300 text-stone-700 hover:border-rose-400 hover:text-rose-700'}`}
                          >
                            {a.label}
                          </button>
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default AdminBorrowRequestsPage
