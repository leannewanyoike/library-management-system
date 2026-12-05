import { startTransition } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useReadingList } from '../context/ReadingListContext.jsx'
import useOfferWaiting from '../hooks/useOfferWaiting.js'

const navClass = ({ isActive }) =>
  `whitespace-nowrap rounded-lg px-3 py-1.5 transition ${
    isActive ? 'bg-stone-100 text-stone-900' : 'text-stone-600 hover:text-emerald-800'
  }`

function Navbar() {
  // Read shared state straight from context - nothing is passed down as props
  const { readingList } = useReadingList()
  const { user, role, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const offerWaiting = useOfferWaiting()
  const count = readingList.length

  const handleLogout = () => {
    // Go home and clear the session in one update. Otherwise a protected page could
    // render once without a token and redirect to /login on its own.
    startTransition(() => {
      navigate('/', { replace: true })
      logout()
    })
  }

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-800 font-serif text-lg font-bold text-amber-50">
            L
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-stone-900">
            Library Catalog
          </span>
        </Link>

        <nav
          className="order-last flex w-full items-center gap-1 overflow-x-auto text-sm sm:order-none sm:w-auto sm:flex-1"
          aria-label="Main"
        >
          <NavLink to="/" end className={navClass}>
            Browse
          </NavLink>
          <NavLink to="/reading-list" className={navClass} aria-label={`Reading list, ${count} ${count === 1 ? 'book' : 'books'}`}>
            Reading list
            <span
              data-testid="reading-list-count"
              className={`ml-1.5 rounded-full px-1.5 py-0.5 text-xs font-medium ${
                count > 0 ? 'bg-emerald-800 text-white' : 'bg-stone-200 text-stone-600'
              }`}
            >
              {count}
            </span>
          </NavLink>
          <NavLink to="/book-space" className={navClass}>
            Book a space
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/my-library" className={navClass}>
              My library
              {offerWaiting && (
                <span
                  role="img"
                  aria-label="A copy is waiting for you"
                  className="ml-1.5 inline-block h-2 w-2 rounded-full bg-amber-500 align-middle"
                />
              )}
            </NavLink>
          )}
          {role === 'LIBRARIAN' && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          {isAuthenticated ? (
            <>
              {user && (
                <span className="text-stone-600">
                  Hi, <span className="font-medium text-stone-900">{user.name.split(' ')[0]}</span>
                  {user.role === 'LIBRARIAN' && (
                    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                      Librarian
                    </span>
                  )}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-stone-700 hover:border-stone-400"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-stone-700 hover:text-emerald-800">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-emerald-800 px-3 py-1.5 text-white hover:bg-emerald-900"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
