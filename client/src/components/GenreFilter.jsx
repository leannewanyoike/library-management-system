import { useEffect, useState } from 'react'
import { api, isCanceled } from '../api/client.js'

// A row of genre "chips" loaded from GET /genres. "All" clears the filter.
function GenreFilter({ selectedGenreId, onChange }) {
  const [genres, setGenres] = useState([])

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/genres', { signal: controller.signal })
      .then((res) => setGenres(res.data))
      .catch((err) => {
        if (!isCanceled(err)) console.error(err)
      })
    return () => controller.abort()
  }, [])

  const chip = (active) =>
    `rounded-full border px-3 py-1.5 text-sm transition ${
      active
        ? 'border-emerald-800 bg-emerald-800 text-white'
        : 'border-stone-300 bg-white text-stone-700 hover:border-emerald-700 hover:text-emerald-800'
    }`

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by genre">
      <button
        type="button"
        className={chip(!selectedGenreId)}
        aria-pressed={!selectedGenreId}
        onClick={() => onChange(null)}
      >
        All
      </button>
      {genres.map((g) => (
        <button
          key={g.id}
          type="button"
          className={chip(selectedGenreId === g.id)}
          aria-pressed={selectedGenreId === g.id}
          onClick={() => onChange(g.id)}
        >
          {g.name}
          {g._count && <span className="ml-1.5 opacity-60">{g._count.books}</span>}
        </button>
      ))}
    </div>
  )
}

export default GenreFilter
