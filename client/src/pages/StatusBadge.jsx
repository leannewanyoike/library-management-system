const STYLES = {
  REQUESTED: 'bg-sky-50 text-sky-800 ring-sky-200',
  APPROVED: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  BORROWED: 'bg-amber-50 text-amber-800 ring-amber-200',
  OVERDUE: 'bg-rose-50 text-rose-800 ring-rose-200',
  RETURNED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  CANCELLED: 'bg-stone-100 text-stone-600 ring-stone-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  WAITING: 'bg-sky-50 text-sky-800 ring-sky-200',
  OFFERED: 'bg-amber-50 text-amber-800 ring-amber-200',
  FULFILLED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  DECLINED: 'bg-stone-100 text-stone-600 ring-stone-200',
  EXPIRED: 'bg-stone-100 text-stone-600 ring-stone-200',
}

function StatusBadge({ status, overdue = false }) {
  const shown = overdue && status === 'BORROWED' ? 'OVERDUE' : status
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[shown] ?? STYLES.CANCELLED}`}
    >
      {shown.charAt(0) + shown.slice(1).toLowerCase()}
    </span>
  )
}

export default StatusBadge