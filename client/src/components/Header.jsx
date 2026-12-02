import { Link } from 'react-router-dom'

function Header() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-800 font-serif text-lg font-bold text-amber-50">
            L
          </span>
          <span className="font-serif text-xl font-semibold tracking-tight text-stone-900">
            Library Catalog
          </span>
        </Link>
        <nav className="text-sm text-stone-500">
          <Link to="/" className="hover:text-emerald-800">
            Browse books
          </Link>
        </nav>
      </div>
    </header>
  )
}

export default Header
