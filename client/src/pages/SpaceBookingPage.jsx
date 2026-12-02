// Study space booking: a controlled form with a space dropdown and date / startTime / endTime
// inputs. It's only reachable through <ProtectedRoute>. Next week it will POST to the API.
import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { CLOSING_TIME, MAX_HOURS, OPENING_TIME, STUDY_SPACES } from '../data/spaces.js'
import FormField, { inputClass } from '../components/FormField.jsx'

const EMPTY_FORM = { spaceId: '', date: '', startTime: '', endTime: '', purpose: '' }

// "YYYY-MM-DD" for today in the user's own timezone (toISOString would use UTC)
function todayLocal() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function nowMinutes() {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

// Every rule in one place. The server will check these again next week.
function validate(form) {
  const errors = {}
  if (!form.spaceId) errors.spaceId = 'Choose a study space.'
  if (!form.date) errors.date = 'Pick a date.'
  else if (form.date < todayLocal()) errors.date = "You can't book a date in the past."

  if (!form.startTime) errors.startTime = 'Pick a start time.'
  else if (form.startTime < OPENING_TIME || form.startTime >= CLOSING_TIME)
    errors.startTime = `The library is open ${OPENING_TIME}-${CLOSING_TIME}.`
  else if (form.date === todayLocal() && toMinutes(form.startTime) <= nowMinutes())
    errors.startTime = 'That time has already passed today.'

  if (!form.endTime) errors.endTime = 'Pick an end time.'
  else if (form.startTime && form.endTime <= form.startTime) errors.endTime = 'End must be after the start.'
  else if (form.endTime > CLOSING_TIME) errors.endTime = `The library closes at ${CLOSING_TIME}.`
  else if (form.startTime && toMinutes(form.endTime) - toMinutes(form.startTime) > MAX_HOURS * 60)
    errors.endTime = `Bookings can be at most ${MAX_HOURS} hours.`
  return errors
}

function formatDuration(start, end) {
  const mins = toMinutes(end) - toMinutes(start)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ')
}

function SpaceBookingPage() {
  const { user } = useAuth()
  // One state object for every field, updated by one shared handleChange
  const [form, setForm] = useState(EMPTY_FORM)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(null)

  const errors = validate(form)
  const isValid = Object.keys(errors).length === 0
  const showError = (field) => (touched[field] ? errors[field] : undefined)

  // [e.target.name] picks which field to update, so one handler serves them all
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const handleBlur = (e) => setTouched({ ...touched, [e.target.name]: true })

  const handleSubmit = (e) => {
    e.preventDefault()
    setTouched({ spaceId: true, date: true, startTime: true, endTime: true })
    if (!isValid) return
    // Next week: await api.post('/bookings', payload)
    const payload = {
      spaceId: Number(form.spaceId),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      ...(form.purpose.trim() && { purpose: form.purpose.trim() }),
    }
    setSubmitted(payload)
  }

  const heading = (
    <div>
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-900">Book a study space</h1>
      <p className="mt-1 text-stone-500">
        Open {OPENING_TIME}-{CLOSING_TIME} daily. Book up to {MAX_HOURS} hours at a time.
      </p>
    </div>
  )

  if (submitted) {
    const space = STUDY_SPACES.find((s) => s.id === submitted.spaceId)
    const dateLabel = new Date(`${submitted.date}T00:00`).toLocaleDateString(undefined, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    return (
      <div className="mx-auto max-w-xl space-y-6">
        {heading}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <p className="text-sm font-medium uppercase tracking-wider text-emerald-800">Request ready</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-stone-900">{space.name}</h2>
          <p className="mt-1 text-stone-700">
            {dateLabel}, {submitted.startTime}-{submitted.endTime} (
            {formatDuration(submitted.startTime, submitted.endTime)})
          </p>
          <p className="mt-4 text-sm text-stone-600">
            Booking requests will be sent to the API next week, where they'll be checked for clashes. This is
            the request that will be sent:
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-stone-900 p-3 text-xs text-emerald-100">
            {`POST /bookings\n${JSON.stringify(submitted, null, 2)}`}
          </pre>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FORM)
              setTouched({})
              setSubmitted(null)
            }}
            className="mt-5 rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white hover:bg-emerald-900"
          >
            Book another space
          </button>
        </div>
      </div>
    )
  }

  const selectedSpace = STUDY_SPACES.find((s) => String(s.id) === form.spaceId)

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {heading}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        {user && (
          <p className="text-sm text-stone-500">
            Booking as <span className="font-medium text-stone-800">{user.name}</span>
          </p>
        )}

        <FormField
          label="Study space"
          id="spaceId"
          error={showError('spaceId')}
          hint={
            selectedSpace &&
            `${selectedSpace.seats} ${selectedSpace.seats === 1 ? 'seat' : 'seats'} · ${selectedSpace.features}`
          }
        >
          <select
            id="spaceId"
            name="spaceId"
            value={form.spaceId}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!showError('spaceId')}
            className={inputClass}
          >
            <option value="">Select a study space</option>
            {STUDY_SPACES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.seats} {s.seats === 1 ? 'seat' : 'seats'})
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Date" id="date" error={showError('date')}>
          <input
            type="date"
            id="date"
            name="date"
            min={todayLocal()}
            value={form.date}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!showError('date')}
            className={inputClass}
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Start time" id="startTime" error={showError('startTime')}>
            <input
              type="time"
              id="startTime"
              name="startTime"
              min={OPENING_TIME}
              max={CLOSING_TIME}
              step={900}
              value={form.startTime}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={!!showError('startTime')}
              className={inputClass}
            />
          </FormField>
          <FormField
            label="End time"
            id="endTime"
            error={showError('endTime')}
            hint={
              !errors.startTime && !errors.endTime && form.startTime && form.endTime
                ? formatDuration(form.startTime, form.endTime)
                : `Up to ${MAX_HOURS} hours`
            }
          >
            <input
              type="time"
              id="endTime"
              name="endTime"
              min={OPENING_TIME}
              max={CLOSING_TIME}
              step={900}
              value={form.endTime}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={!!showError('endTime')}
              className={inputClass}
            />
          </FormField>
        </div>

        <FormField label="Purpose (optional)" id="purpose">
          <input
            type="text"
            id="purpose"
            name="purpose"
            maxLength={120}
            placeholder="e.g. Group project meeting"
            value={form.purpose}
            onChange={handleChange}
            className={inputClass}
          />
        </FormField>

        <button
          type="submit"
          className="w-full rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-900"
        >
          Request booking
        </button>
      </form>
    </div>
  )
}

export default SpaceBookingPage
