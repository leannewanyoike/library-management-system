import { Link } from 'react-router-dom'
import { useReadingList } from '../context/ReadingListContext.jsx'

// Shown once after login when books saved as a guest were moved into the account
function MergeNotice() {
  const { mergedCount, dismissMergeNotice } = useReadingList()
  if (!mergedCount) return null

  return (
    <div
      role="status"
      className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <p>
        The {mergedCount === 1 ? 'book' : `${mergedCount} books`} you saved before logging in{' '}
        {mergedCount === 1 ? 'is' : 'are'} now on your account's{' '}
        <Link to="/reading-list" onClick={dismissMergeNotice} className="font-medium underline">
          reading list
        </Link>
        .
      </p>
      <button
        type="button"
        onClick={dismissMergeNotice}
        aria-label="Dismiss"
        className="text-emerald-700 hover:text-emerald-900"
      >
        ✕
      </button>
    </div>
  )
}

export default MergeNotice
