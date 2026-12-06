import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getMyWaitlist } from '../api/waitlist.js'
import { useAuth } from '../context/AuthContext.jsx'

// True when the logged-in patron has an OFFERED waitlist entry (used for the navbar dot).
// It checks again on every page change, and stays quiet if the waitlist API isn't deployed yet.
export default function useOfferWaiting() {
  const { token } = useAuth()
  const { pathname } = useLocation()
  const [state, setState] = useState({ token: null, waiting: false })

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    getMyWaitlist(controller.signal)
      .then((entries) => setState({ token, waiting: entries.some((e) => e.status === 'OFFERED') }))
      .catch(() => {})
    return () => controller.abort()
  }, [token, pathname])

  // Ignore a result that belongs to a previous login
  return Boolean(token) && state.token === token && state.waiting
}