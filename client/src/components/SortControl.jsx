// Sort the catalog by title or author. The value is "field:order", e.g. "author:asc".
const OPTIONS = [
  { value: 'title:asc', label: 'Title (A-Z)' },
  { value: 'title:desc', label: 'Title (Z-A)' },
  { value: 'author:asc', label: 'Author (A-Z)' },
  { value: 'author:desc', label: 'Author (Z-A)' },
]

function SortControl({ value, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm text-stone-600">
      Sort by
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm text-stone-800 shadow-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export default SortControl
