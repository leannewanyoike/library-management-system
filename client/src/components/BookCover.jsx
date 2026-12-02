import { useState } from 'react'

// Muted cover colours, picked from the book's id so each book keeps the same one
const PALETTE = [
  'from-emerald-800 to-emerald-950',
  'from-amber-700 to-amber-900',
  'from-sky-800 to-slate-900',
  'from-rose-800 to-rose-950',
  'from-stone-600 to-stone-800',
  'from-teal-700 to-teal-900',
]

// Shows the real cover from Open Library when one exists, otherwise a styled placeholder.
function BookCover({ book, size = 'M', className = '' }) {
  const [failed, setFailed] = useState(false)
  const showImage = book.isbn && !failed

  return (
    <div className={`relative overflow-hidden rounded-md shadow-md ${className}`}>
      <div
        className={`absolute inset-0 flex flex-col justify-between bg-gradient-to-br p-3 text-amber-50 ${
          PALETTE[book.id % PALETTE.length]
        }`}
      >
        {size === 'S' ? (
          // Too small for text: just the title's first letter
          <p className="m-auto font-serif text-xl font-semibold">{book.title.charAt(0)}</p>
        ) : (
          <>
            <p className="line-clamp-4 font-serif text-sm font-semibold leading-snug">{book.title}</p>
            <p className="text-[11px] uppercase tracking-wider opacity-80">{book.author}</p>
          </>
        )}
      </div>
      {showImage && (
        <img
          src={`https://covers.openlibrary.org/b/isbn/${book.isbn}-${size}.jpg?default=false`}
          alt={`Cover of ${book.title}`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="relative h-full w-full object-cover"
        />
      )}
    </div>
  )
}

export default BookCover
