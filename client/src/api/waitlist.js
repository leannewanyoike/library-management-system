// Every waitlist call lives here, so the screens never build URLs themselves.
// Routes and response shapes follow docs/waitlist-spec.md.
//
// To work on the screens before the backend routes are merged, create
// client/.env.local (it is git-ignored) containing:  VITE_USE_MOCK_WAITLIST=true
// Never put that flag in client/.env, which is committed and used in production.
import { api } from './client.js'

export const MOCK = import.meta.env.VITE_USE_MOCK_WAITLIST === 'true'

// True when every copy is out. GET /books/:id returns availableCopies (see the spec);
// until the backend sends it, the borrow button keeps working as before.
export const hasNoCopies = (book) => MOCK || book.availableCopies === 0

// The API answers 404 for /waitlist routes that are not deployed yet
export const isNotAvailable = (err) => err.response?.status === 404

// ---------- mock data (only used when MOCK is true) ----------
const delay = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms))
const hoursFromNow = (h) => new Date(Date.now() + h * 3600 * 1000).toISOString()

let mockId = 200
let mockEntries = [
  {
    id: 101,
    status: 'WAITING',
    position: 2,
    offerExpiresAt: null,
    book: { id: 5, title: 'Dune', author: 'Frank Herbert' },
  },
  {
    id: 102,
    status: 'OFFERED',
    position: null,
    offerExpiresAt: hoursFromNow(36),
    book: { id: 8, title: 'Foundation', author: 'Isaac Asimov' },
  },
]

function setMockStatus(id, status) {
  mockEntries = mockEntries.map((e) => (e.id === id ? { ...e, status, position: null } : e))
  return mockEntries.find((e) => e.id === id)
}

// ---------- public functions ----------

// GET /waitlist/mine -> the patron's active and recent entries
export async function getMyWaitlist(signal) {
  if (MOCK) {
    await delay()
    return mockEntries.map((e) => ({ ...e }))
  }
  const res = await api.get('/waitlist/mine', { signal })
  return res.data
}

// POST /waitlist { bookId } -> 201 the new entry, with its position
export async function joinWaitlist(bookId) {
  if (MOCK) {
    await delay()
    const entry = {
      id: ++mockId,
      status: 'WAITING',
      position: 4,
      offerExpiresAt: null,
      book: { id: bookId, title: `Book #${bookId}`, author: 'Sample author' },
    }
    mockEntries = [...mockEntries, entry]
    return entry
  }
  const res = await api.post('/waitlist', { bookId })
  return res.data
}

// DELETE /waitlist/:id -> 204
export async function leaveWaitlist(entryId) {
  if (MOCK) {
    await delay()
    setMockStatus(entryId, 'CANCELLED')
    return null
  }
  await api.delete(`/waitlist/${entryId}`)
  return null
}

// POST /waitlist/:id/accept -> 201 { entry, borrowRequest }
export async function acceptOffer(entryId) {
  if (MOCK) {
    await delay()
    const entry = setMockStatus(entryId, 'FULFILLED')
    return { entry, borrowRequest: { id: 1, status: 'REQUESTED' } }
  }
  const res = await api.post(`/waitlist/${entryId}/accept`)
  return res.data
}

// POST /waitlist/:id/decline -> 200 the entry
export async function declineOffer(entryId) {
  if (MOCK) {
    await delay()
    return setMockStatus(entryId, 'DECLINED')
  }
  const res = await api.post(`/waitlist/${entryId}/decline`)
  return res.data
}

// GET /admin/waitlist (LIBRARIAN) -> the queue for each book, in order
export async function getAdminWaitlist(signal) {
  if (MOCK) {
    await delay()
    return [
      {
        book: { id: 5, title: 'Dune' },
        entries: [
          { id: 1, position: 1, status: 'OFFERED', user: { name: 'Amina Otieno', email: 'amina@example.com' } },
          { id: 2, position: 2, status: 'WAITING', user: { name: 'Brian Kamau', email: 'brian@example.com' } },
        ],
      },
      {
        book: { id: 8, title: 'Foundation' },
        entries: [
          { id: 3, position: 1, status: 'WAITING', user: { name: 'Cynthia Wanjiru', email: 'cynthia@example.com' } },
        ],
      },
    ]
  }
  const res = await api.get('/admin/waitlist', { signal })
  return res.data
}