// Small display helpers shared by the patron and admin pages

export const formatDate = (iso, opts = {}) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...opts,
      })
    : '-'

// Booking dates are stored as "YYYY-MM-DDT00:00:00.000Z"; show the calendar day itself
export const formatDay = (iso) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T00:00`).toLocaleDateString(undefined, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      })
    : '-'

export const formatMoney = (amount) => `KES ${Number(amount ?? 0).toLocaleString()}`

// "YYYY-MM-DD" for today, or `days` from today, in the user's own time zone
export function localDate(days = 0) {
  const d = new Date(Date.now() + days * 864e5)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
