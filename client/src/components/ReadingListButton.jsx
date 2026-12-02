import { useReadingList } from '../context/ReadingListContext.jsx'

// Adds the book to the reading list, or removes it if it's already there.
function ReadingListButton({ book, size = 'sm' }) {
  const { isInList, addBook, removeBook } = useReadingList()
  const saved = isInList(book.id)

  const handleClick = (e) => {
    // The button sits inside a card that is a <Link>: don't also open the book
    e.preventDefault()
    e.stopPropagation()
    if (saved) removeBook(book.id)
    else addBook(book)
  }

  const sizes = size === 'lg' ? 'px-4 py-2 text-sm' : 'px-2.5 py-1 text-xs'
  const look = saved
    ? 'border-emerald-800 bg-emerald-800 text-white hover:bg-emerald-900'
    : 'border-stone-300 bg-white text-stone-700 hover:border-emerald-700 hover:text-emerald-800'

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition ${sizes} ${look}`}
    >
      <span aria-hidden="true">{saved ? '✓' : '+'}</span>
      {saved ? 'On reading list' : 'Reading list'}
    </button>
  )
}

export default ReadingListButton
