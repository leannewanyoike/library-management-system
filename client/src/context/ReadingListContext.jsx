import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState } from 'react'
import { api, isCanceled } from '../api/client.js'
import { useAuth } from './AuthContext.jsx'

export const READING_STATUSES = {
  WANT_TO_READ: 'Want to read',
  READING: 'Reading',
  FINISHED: 'Finished',
}

// Guests' lists live under one key; each logged-in user's list is cached under their own key
const GUEST_KEY = 'library.readingList'
const userKey = (userId) => `library.readingList.user.${userId}`

// ---- Reducer: every way the reading list can change ------------------------
// state = { owner: <localStorage key this list belongs to>, items: [...] }
function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      if (state.items.some((item) => item.id === action.payload.id)) return state // no duplicates
      const { id, title, author, isbn, genre } = action.payload
      const item = {
        id,
        title,
        author,
        isbn: isbn ?? null,
        genreName: genre?.name ?? null,
        status: 'WANT_TO_READ',
        addedAt: new Date().toISOString(),
      }
      return { ...state, items: [...state.items, item] }
    }
    case 'REMOVE_BOOK':
      return { ...state, items: state.items.filter((item) => item.id !== action.payload) }
    case 'UPDATE_STATUS':
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.payload.id ? { ...item, status: action.payload.status } : item,
        ),
      }
    case 'CLEAR_LIST':
      return { ...state, items: [] }
    case 'LOAD_LIST': // replace the whole list (from localStorage or from the API)
      return { owner: action.payload.owner, items: action.payload.items }
    default:
      return state
  }
}

// ---- localStorage ------------------------------------------------------------
function loadItems(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function saveItems(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // storage full or blocked: the list still works until the tab closes
  }
}

// The API returns { bookId, status, addedAt, book: {...} }; convert to the shape the UI uses
const fromServer = (row) => ({
  id: row.bookId,
  title: row.book.title,
  author: row.book.author,
  isbn: row.book.isbn,
  genreName: row.book.genre?.name ?? null,
  status: row.status,
  addedAt: row.addedAt,
})

const ReadingListContext = createContext(null)

export function ReadingListProvider({ children }) {
  const { userId } = useAuth()
  const owner = userId ? userKey(userId) : GUEST_KEY

  // Restore the list from localStorage when the app starts
  const [state, dispatch] = useReducer(readingListReducer, owner, (key) => ({
    owner: key,
    items: loadItems(key),
  }))
  const [mergedCount, setMergedCount] = useState(0)
  const previousUserId = useRef(userId)

  // Persist every change to localStorage
  useEffect(() => {
    saveItems(state.owner, state.items)
  }, [state])

  const reloadFromServer = useCallback(() => {
    if (!userId) return
    api
      .get('/reading-list')
      .then((res) =>
        dispatch({ type: 'LOAD_LIST', payload: { owner: userKey(userId), items: res.data.map(fromServer) } }),
      )
      .catch(() => {})
  }, [userId])

  // When someone logs in: merge the guest list into their account, then use the account's list.
  // When they log out: forget their cached copy and go back to the (now empty) guest list.
  useEffect(() => {
    const previous = previousUserId.current
    previousUserId.current = userId

    if (!userId) {
      if (previous) localStorage.removeItem(userKey(previous))
      dispatch({ type: 'LOAD_LIST', payload: { owner: GUEST_KEY, items: loadItems(GUEST_KEY) } })
      return
    }

    const key = userKey(userId)
    dispatch({ type: 'LOAD_LIST', payload: { owner: key, items: loadItems(key) } }) // cached copy first

    const guestItems = loadItems(GUEST_KEY)
    const controller = new AbortController()
    const request = guestItems.length
      ? api.post(
          '/reading-list/merge',
          { items: guestItems.map((item) => ({ bookId: item.id, status: item.status })) },
          { signal: controller.signal },
        )
      : api.get('/reading-list', { signal: controller.signal })

    request
      .then((res) => {
        if (guestItems.length) {
          localStorage.removeItem(GUEST_KEY) // merged: the guest copy is no longer needed
          setMergedCount(guestItems.length)
        }
        dispatch({ type: 'LOAD_LIST', payload: { owner: key, items: res.data.map(fromServer) } })
      })
      .catch((err) => {
        if (!isCanceled(err)) console.error('Could not sync the reading list', err)
      })

    return () => controller.abort()
  }, [userId])

  // For logged-in users, send each change to the API too. If a call fails,
  // reload from the server so the screen matches what's really saved.
  const remote = (call) => {
    if (userId) call().catch(reloadFromServer)
  }

  const value = {
    readingList: state.items,
    dispatch,
    isSynced: !!userId,
    mergedCount,
    dismissMergeNotice: () => setMergedCount(0),
    isInList: (bookId) => state.items.some((item) => item.id === bookId),
    addBook: (book) => {
      dispatch({ type: 'ADD_BOOK', payload: book })
      remote(() => api.post('/reading-list', { bookId: book.id }))
    },
    removeBook: (bookId) => {
      dispatch({ type: 'REMOVE_BOOK', payload: bookId })
      remote(() => api.delete(`/reading-list/${bookId}`))
    },
    updateStatus: (bookId, status) => {
      dispatch({ type: 'UPDATE_STATUS', payload: { id: bookId, status } })
      remote(() => api.patch(`/reading-list/${bookId}`, { status }))
    },
    clearList: () => {
      dispatch({ type: 'CLEAR_LIST' })
      remote(() => api.delete('/reading-list'))
    },
  }

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>
}

export function useReadingList() {
  const ctx = useContext(ReadingListContext)
  if (!ctx) throw new Error('useReadingList must be used inside <ReadingListProvider>')
  return ctx
}
