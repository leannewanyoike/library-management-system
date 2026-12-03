import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api, errorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

// "Request to borrow" for one book. `openStatus` is the status of an existing open
// request for this book, if the parent already knows it (e.g. on the reading list).
function BorrowButton({ bookId, openStatus, onRequested, size = 'sm' }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  const [state, setState] = useState({ status: 'idle', message: null })

  const sizes = size === 'lg' ? 'px-4 py-2 text-sm' : 'px-2.5 py-1 text-xs'

  if (!isAuthenticated) {
    return (
      <Link
        to="/login"
        state={{ from: location }}
        className={`inline-flex items-center rounded-full border border-stone-300 bg-white font-medium text-stone-700 hover:border-emerald-700 hover:text-emerald-800 ${sizes}`}
      >
        Log in to borrow
      </Link>
    )
  }

  if (openStatus || state.status === 'done') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-sky-50 font-medium text-sky-800 ${sizes}`}
      >
        ✓ {openStatus && openStatus !== 'REQUESTED' ? openStatus.toLowerCase() : 'Requested'}
      </span>
    )
  }

  const request = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    setState({ status: 'sending', message: null })
    try {
      const res = await api.post('/borrow-requests', { bookId })
      setState({ status: 'done', message: null })
      onRequested?.(res.data)
    } catch (err) {
      setState({ status: 'error', message: errorMessage(err) })
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={request}
        disabled={state.status === 'sending'}
        className={`inline-flex items-center rounded-full bg-emerald-800 font-medium text-white hover:bg-emerald-900 disabled:opacity-60 ${sizes}`}
      >
        {state.status === 'sending' ? 'Requesting...' : 'Request to borrow'}
      </button>
      {state.message && <span className="text-xs text-rose-700">{state.message}</span>}
    </span>
  )
}

export default BorrowButton
