import { useCallback, useState } from 'react'
import BookGrid from '../components/BookGrid.jsx'
import GenreFilter from '../components/GenreFilter.jsx'
import SearchBar from '../components/SearchBar.jsx'
import SortControl from '../components/SortControl.jsx'

// HomePage owns the shared filter state ("lifting state up"):
// SearchBar, GenreFilter and SortControl report changes through callback props,
// and BookGrid receives the current values as props and fetches with them.
function HomePage() {
  const [search, setSearch] = useState('')
  const [genreId, setGenreId] = useState(null)
  const [sort, setSort] = useState('title:asc')
  const [page, setPage] = useState(1)

  // Any new filter starts again from page 1.
  // useCallback keeps handleSearch the same function between renders, so
  // SearchBar's debounce effect doesn't restart just because HomePage re-rendered.
  const handleSearch = useCallback((query) => {
    setSearch(query)
    setPage(1)
  }, [])

  const handleGenreChange = (id) => {
    setGenreId(id)
    setPage(1)
  }

  const handleSortChange = (value) => {
    setSort(value)
    setPage(1)
  }

  const handlePageChange = (newPage) => {
    setPage(newPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-900">
          Browse the collection
        </h1>
        <p className="mt-1 text-stone-500">Search by title or author, or narrow it down by genre.</p>
      </section>

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <SearchBar onSearch={handleSearch} />
          </div>
          <SortControl value={sort} onChange={handleSortChange} />
        </div>
        <GenreFilter selectedGenreId={genreId} onChange={handleGenreChange} />
      </section>

      <BookGrid
        search={search}
        genreId={genreId}
        sort={sort}
        page={page}
        onPageChange={handlePageChange}
      />
    </div>
  )
}

export default HomePage
