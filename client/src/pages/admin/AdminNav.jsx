import { NavLink } from 'react-router-dom'

const tab = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm transition ${isActive ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-200'}`

function AdminNav() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-amber-700">Librarian</p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-900">Dashboard</h1>
      </div>
      <nav className="flex flex-wrap gap-1" aria-label="Admin">
        <NavLink to="/admin/borrow-requests" className={tab}>
          Borrow requests
        </NavLink>
        <NavLink to="/admin/bookings" className={tab}>
          Space bookings
        </NavLink>
        <NavLink to="/admin/waitlist" className={tab}>
          Waitlist
        </NavLink>
        <NavLink to="/admin/books" className={tab}>
          Books
        </NavLink>
      </nav>
    </div>
  )
}

export default AdminNav