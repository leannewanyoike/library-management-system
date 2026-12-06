import { useState } from 'react'
import { errorMessage } from '../api/client.js'
import { inputClass } from './FormField.jsx'
import { StarInput } from './StarRating.jsx'

const MAX_COMMENT = 2000

// Used both to write a new review and to edit an existing one.
// `onSubmit({ rating, comment })` must return a promise; its error is shown here.
function ReviewForm({ initial, submitLabel = 'Post review', onSubmit, onCancel }) {
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [comment, setComment] = useState(initial?.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [ratingMissing, setRatingMissing] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!rating) {
      setRatingMissing(true)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit({ rating, comment: comment.trim() })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-stone-200 bg-white p-4" noValidate>
      <StarInput
        value={rating}
        invalid={ratingMissing}
        onChange={(n) => {
          setRating(n)
          setRatingMissing(false)
        }}
      />
      {ratingMissing && (
        <p role="alert" className="text-xs text-rose-700">
          Choose from 1 to 5 stars.
        </p>
      )}

      <div>
        <label htmlFor="review-comment" className="text-sm font-medium text-stone-700">
          Comment <span className="font-normal text-stone-500">(optional)</span>
        </label>
        <textarea
          id="review-comment"
          rows={3}
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What did you think of it?"
          className={`mt-1 ${inputClass}`}
          aria-describedby="review-comment-count"
        />
        <p id="review-comment-count" className="mt-1 text-right text-xs text-stone-500">
          {comment.length}/{MAX_COMMENT}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 disabled:opacity-60"
        >
          {busy ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm text-stone-700 hover:border-stone-400"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default ReviewForm
