import { Link } from 'react-router-dom'
import BookCover from './BookCover.jsx'
import ReadingListButton from './ReadingListButton.jsx'

function BookCard({ book }) {
  return (
    <Link
      to={`/books/${book.id}`}
      className="group flex flex-col rounded-xl border border-stone-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-700/40 hover:shadow-md"
    >
      <BookCover book={book} className="aspect-[2/3] w-full" />
      <div className="mt-3 flex flex-1 flex-col">
        <h3 className="font-serif text-base font-semibold leading-snug text-stone-900 group-hover:text-emerald-800">
          {book.title}
        </h3>
        <p className="mt-0.5 text-sm text-stone-600">{book.author}</p>
        <div className="mt-auto flex items-center justify-between pt-3 text-xs text-stone-500">
          {book.genre && (
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600">{book.genre.name}</span>
          )}
          {book.publishedYear && <span>{book.publishedYear}</span>}
        </div>
        <div className="pt-3">
          <ReadingListButton book={book} />
        </div>
      </div>
    </Link>
  )
}

export default BookCard
