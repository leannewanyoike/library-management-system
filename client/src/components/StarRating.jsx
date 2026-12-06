import { useId, useState } from 'react'

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

// Read-only stars, e.g. <Stars rating={4} />. Screen readers hear "4 out of 5 stars".
export function Stars({ rating, className = '' }) {
  const filled = Math.round(rating)
  return (
    <span className={`text-amber-500 ${className}`} role="img" aria-label={`${rating} out of 5 stars`}>
      <span aria-hidden="true">{'★'.repeat(filled)}</span>
      <span aria-hidden="true" className="text-stone-300">
        {'★'.repeat(5 - filled)}
      </span>
    </span>
  )
}

// Star picker for the review form. It is a radio group, so it works with the
// keyboard (arrow keys) and is announced properly by screen readers.
export function StarInput({ value, onChange, invalid = false }) {
  const name = useId()
  const [hover, setHover] = useState(0)
  const shown = hover || value

  return (
    <fieldset aria-invalid={invalid || undefined}>
      <legend className="text-sm font-medium text-stone-700">Your rating</legend>
      <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label
            key={n}
            className="cursor-pointer rounded text-3xl leading-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-700"
            onMouseEnter={() => setHover(n)}
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="sr-only"
            />
            <span aria-hidden="true" className={n <= shown ? 'text-amber-500' : 'text-stone-300'}>
              ★
            </span>
            <span className="sr-only">
              {n} {n === 1 ? 'star' : 'stars'}: {LABELS[n]}
            </span>
          </label>
        ))}
        <span className="ml-2 text-sm text-stone-500" aria-hidden="true">
          {LABELS[shown]}
        </span>
      </div>
    </fieldset>
  )
}
