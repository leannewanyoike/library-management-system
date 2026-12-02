import { useEffect, useState } from 'react'

const DEBOUNCE_MS = 400

// Holds what the user is typing, and only reports it upward (onSearch)
// after they've paused typing for 400ms.
function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    // Schedule a search for this query...
    const timer = setTimeout(() => onSearch(query.trim()), DEBOUNCE_MS)
    // ...but if the user types again before it fires, cancel it.
    return () => clearTimeout(timer)
  }, [query, onSearch])

  return (
    <div className="relative">
      <svg
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M9 3.5a5.5 5.5 0 1 0 3.36 9.86l3.64 3.64a.75.75 0 1 0 1.06-1.06l-3.64-3.64A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
          clipRule="evenodd"
        />
      </svg>
      <input
        type="search"
        placeholder="Search by title or author..."
        aria-label="Search books by title or author"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-lg border border-stone-300 bg-white py-2.5 pl-9 pr-3 text-sm shadow-sm outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
      />
    </div>
  )
}

export default SearchBar
