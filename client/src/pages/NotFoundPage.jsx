import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <p className="font-serif text-5xl font-semibold text-stone-300">404</p>
      <p className="mt-2 text-stone-600">This page isn't on our shelves.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white hover:bg-emerald-900"
      >
        Back to the catalog
      </Link>
    </div>
  )
}

export default NotFoundPage
