import { useCallback, useEffect, useState } from 'react'
import { api, errorMessage, isCanceled } from '../../api/client.js'
import StatusBadge from '../../components/StatusBadge.jsx'
import { formatDay, localDate } from '../../lib/format.js'
import AdminNav from './AdminNav.jsx'

function AdminBookingsPage() {
  const [date, setDate] = useState('') // '' = every day
  const [status, setStatus] = useState('CONFIRMED')
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(
    (signal) => {
      const params = {}
      if (date) params.date = date
      if (status) params.status = status
      api
        .get('/admin/bookings', { params, signal })
        .then((res) => setBookings(res.data))
        .catch((err) => {
          if (!isCanceled(err)) setError(errorMessage(err))
        })
    },
    [date, status],
  )

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  const cancel = async (id) => {
    setBusyId(id)
    try {
      await api.patch(`/admin/bookings/${id}/cancel`)
      load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  const today = localDate()

  return (
    <div className="space-y-6">
      <AdminNav />

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-stone-200 bg-white p-4 text-sm">
        <label className="flex flex-col gap-1 text-stone-600">
          Day
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-stone-300 px-2 py-1.5"
          />
        </label>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setDate(today)}
            className="rounded-lg border border-stone-300 px-2.5 py-1.5 hover:border-emerald-700"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setDate(localDate(1))}
            className="rounded-lg border border-stone-300 px-2.5 py-1.5 hover:border-emerald-700"
          >
            Tomorrow
          </button>
          <button
            type="button"
            onClick={() => setDate('')}
            className="rounded-lg border border-stone-300 px-2.5 py-1.5 hover:border-emerald-700"
          >
            All days
          </button>
        </div>
        <label className="flex flex-col gap-1 text-stone-600">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-stone-300 px-2 py-1.5"
          >
            <option value="CONFIRMED">Confirmed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="">Any</option>
          </select>
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!bookings ? (
        <div className="h-40 animate-pulse rounded-xl bg-stone-200/60" aria-busy="true" />
      ) : bookings.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          No bookings{date ? ` on ${formatDay(date)}` : ''}.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Day</th>
                <th className="px-4 py-2.5 font-medium">Time</th>
                <th className="px-4 py-2.5 font-medium">Space</th>
                <th className="px-4 py-2.5 font-medium">Booked by</th>
                <th className="px-4 py-2.5 font-medium">Purpose</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium text-stone-900">{formatDay(b.date)}</td>
                  <td className="px-4 py-3 font-mono text-stone-700">
                    {b.startTime}-{b.endTime}
                  </td>
                  <td className="px-4 py-3 text-stone-800">{b.space.name}</td>
                  <td className="px-4 py-3">
                    <p className="text-stone-800">{b.user.name}</p>
                    <p className="text-xs text-stone-500">{b.user.email}</p>
                  </td>
                  <td className="px-4 py-3 text-stone-600">{b.purpose ?? '-'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {b.status === 'CONFIRMED' && b.date.slice(0, 10) >= today && (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => cancel(b.id)}
                        className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs text-stone-700 hover:border-rose-400 hover:text-rose-700 disabled:opacity-50"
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
    </div>
  )
}

export default AdminBookingsPage
