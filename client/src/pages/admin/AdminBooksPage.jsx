import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage, isCanceled } from '../../api/client.js'
import FormField, { inputClass } from '../../components/FormField.jsx'
import Pagination from '../../components/Pagination.jsx'
import AdminNav from './AdminNav.jsx'

const PAGE_SIZE = 20
const EMPTY = { title: '', author: '', isbn: '', genreId: '', totalCopies: '1', publishedYear: '' }

// Same rules as the API's CreateBookDto, so most mistakes are caught before the request
function validate(form) {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Enter a title.'
  if (!form.author.trim()) errors.author = 'Enter an author.'
  if (!/^(\d{9}[\dX]|\d{13})$/.test(form.isbn.trim())) errors.isbn = 'Use a 10- or 13-digit ISBN, without dashes.'
  if (!form.genreId) errors.genreId = 'Choose a genre.'
  const copies = Number(form.totalCopies)
  if (!Number.isInteger(copies) || copies < 1) errors.totalCopies = 'At least 1 copy.'
  if (form.publishedYear !== '') {
    const year = Number(form.publishedYear)
    if (!Number.isInteger(year) || year < 0 || year > new Date().getFullYear()) errors.publishedYear = 'Enter a valid year.'
  }
  return errors
}

function toPayload(form) {
  const payload = {
    title: form.title.trim(),
    author: form.author.trim(),
    isbn: form.isbn.trim(),
    genreId: Number(form.genreId),
    totalCopies: Number(form.totalCopies),
  }
  if (form.publishedYear !== '') payload.publishedYear = Number(form.publishedYear)
  return payload
}

function BookForm({ book, genres, onSaved, onCancel }) {
  const [form, setForm] = useState(
    book
      ? {
          title: book.title,
          author: book.author,
          isbn: book.isbn ?? '',
          genreId: String(book.genreId),
          totalCopies: String(book.totalCopies),
          publishedYear: book.publishedYear == null ? '' : String(book.publishedYear),
        }
      : EMPTY,
  )
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    setServerError(null)
    try {
      const res = book ? await api.patch(`/books/${book.id}`, toPayload(form)) : await api.post('/books', toPayload(form))
      onSaved(res.data, book ? 'updated' : 'added')
    } catch (err) {
      setServerError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const field = (name) => ({
    id: `book-${name}`,
    value: form[name],
    onChange: set(name),
    'aria-invalid': errors[name] ? true : undefined,
    className: inputClass,
  })

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="font-serif text-xl font-semibold text-stone-900">{book ? `Edit "${book.title}"` : 'Add a book'}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Title" id="book-title" error={errors.title}>
          <input {...field('title')} />
        </FormField>
        <FormField label="Author" id="book-author" error={errors.author}>
          <input {...field('author')} />
        </FormField>
        <FormField label="ISBN" id="book-isbn" error={errors.isbn} hint="10 or 13 digits, no dashes">
          <input {...field('isbn')} inputMode="numeric" />
        </FormField>
        <FormField label="Genre" id="book-genreId" error={errors.genreId}>
          <select {...field('genreId')}>
            <option value="">Choose a genre</option>
            {genres.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Copies" id="book-totalCopies" error={errors.totalCopies}>
          <input {...field('totalCopies')} type="number" min="1" />
        </FormField>
        <FormField label="Year published (optional)" id="book-publishedYear" error={errors.publishedYear}>
          <input {...field('publishedYear')} type="number" min="0" />
        </FormField>
      </div>
      {serverError && (
        <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
          {serverError}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-50"
        >
          {saving ? 'Saving…' : book ? 'Save changes' : 'Add book'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-700 hover:border-stone-500"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function AdminBooksPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState(null)
  const [genres, setGenres] = useState([])
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [editing, setEditing] = useState(null) // null = closed, 'new' = add form, or a book
  const [confirmId, setConfirmId] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(
    (signal) => {
      api
        .get('/books', { params: { search: search || undefined, page, limit: PAGE_SIZE }, signal })
        .then((res) => setResult(res.data))
        .catch((err) => {
          if (!isCanceled(err)) setError(errorMessage(err))
        })
    },
    [search, page],
  )

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load])

  useEffect(() => {
    api
      .get('/genres')
      .then((res) => setGenres(res.data))
      .catch((err) => setError(errorMessage(err)))
  }, [])

  const saved = (book, action) => {
    setEditing(null)
    setNotice(`"${book.title}" ${action}.`)
    load()
  }

  const remove = async (book) => {
    setBusyId(book.id)
    setError(null)
    try {
      await api.delete(`/books/${book.id}`)
      setConfirmId(null)
      setNotice(`"${book.title}" deleted.`)
      // Step back a page if this was the last book on it
      if (result.data.length === 1 && page > 1) setPage(page - 1)
      else load()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminNav />

      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 text-sm">
        <label className="flex flex-col gap-1 text-stone-600">
          Search by title or author
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-72 rounded-lg border border-stone-300 px-2 py-1.5"
          />
        </label>
        {editing === null && (
          <button
            type="button"
            onClick={() => {
              setEditing('new')
              setNotice(null)
            }}
            className="rounded-lg bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-900"
          >
            Add book
          </button>
        )}
      </div>

      {editing !== null && (
        <BookForm
          key={editing === 'new' ? 'new' : editing.id}
          book={editing === 'new' ? null : editing}
          genres={genres}
          onSaved={saved}
          onCancel={() => setEditing(null)}
        />
      )}

      {notice && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}

      {!result ? (
        <div className="h-40 animate-pulse rounded-xl bg-stone-200/60" aria-busy="true" />
      ) : result.data.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
          {search ? `No books match "${search}".` : 'No books in the catalog yet.'}
        </p>
      ) : (
        <>
          <p className="text-sm text-stone-500">
            {result.meta.total} {result.meta.total === 1 ? 'book' : 'books'}
          </p>
          <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-4 py-2.5 font-medium">Author</th>
                  <th className="px-4 py-2.5 font-medium">Genre</th>
                  <th className="px-4 py-2.5 font-medium">ISBN</th>
                  <th className="px-4 py-2.5 font-medium">Copies</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {result.data.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-medium text-stone-900">
                      <Link to={`/books/${b.id}`} className="hover:text-emerald-800 hover:underline">
                        {b.title}
                      </Link>
                      {b.publishedYear && <span className="ml-1 text-xs text-stone-500">({b.publishedYear})</span>}
                    </td>
                    <td className="px-4 py-3 text-stone-700">{b.author}</td>
                    <td className="px-4 py-3 text-stone-600">{b.genre?.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-600">{b.isbn ?? '-'}</td>
                    <td className="px-4 py-3 text-stone-700">{b.totalCopies}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {confirmId === b.id ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-xs text-stone-600">Delete this book?</span>
                          <button
                            type="button"
                            disabled={busyId === b.id}
                            onClick={() => remove(b)}
                            className="rounded-lg bg-rose-700 px-2.5 py-1 text-xs text-white hover:bg-rose-800 disabled:opacity-50"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs text-stone-700"
                          >
                            Keep
                          </button>
                        </span>
                      ) : (
                        <span className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(b)
                              setNotice(null)
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                            className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs text-stone-700 hover:border-emerald-700 hover:text-emerald-800"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(b.id)}
                            className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs text-stone-700 hover:border-rose-400 hover:text-rose-700"
                          >
                            Delete
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={result.meta.page} totalPages={result.meta.totalPages} onPageChange={setPage} />
        </>
      )}
      <p className="text-xs text-stone-500">
        Deleting a book also removes its reviews, reading-list entries and waitlist. Past borrow requests keep the title
        and author.
      </p>
    </div>
  )
}

export default AdminBooksPage
