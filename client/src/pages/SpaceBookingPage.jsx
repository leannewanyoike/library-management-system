// Study space booking: a controlled form with a space dropdown and date / startTime / endTime
// inputs. Only reachable through <ProtectedRoute>. Submits to POST /bookings, where the
// server checks for clashes with other bookings before saving.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage, isCanceled } from '../api/client.js'
import FormField, { inputClass } from '../components/FormField.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { CLOSING_TIME, MAX_HOURS, OPENING_TIME } from '../data/spaces.js'
import { formatDay, localDate } from '../lib/format.js'

const EMPTY_FORM = { spaceId: '', date: '', startTime: '', endTime: '', purpose: '' }

const toMinutes = (time) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function nowTime() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Instant checks in the browser. The server checks all of these again.
function validate(form, takenSlots) {
  const errors = {}
  if (!form.spaceId) errors.spaceId = 'Choose a study space.'
  if (!form.date) errors.date = 'Pick a date.'
  else if (form.date < localDate()) errors.date = "You can't book a date in the past."

  if (!form.startTime) errors.startTime = 'Pick a start time.'
  else if (form.startTime < OPENING_TIME || form.startTime >= CLOSING_TIME)
    errors.startTime = `The library is open ${OPENING_TIME}-${CLOSING_TIME}.`
  else if (form.date === localDate() && form.startTime <= nowTime())
    errors.startTime = 'That time has already passed today.'

  if (!form.endTime) errors.endTime = 'Pick an end time.'
  else if (form.startTime && form.endTime <= form.startTime) errors.endTime = 'End must be after the start.'
  else if (form.endTime > CLOSING_TIME) errors.endTime = `The library closes at ${CLOSING_TIME}.`
  else if (form.startTime && toMinutes(form.endTime) - toMinutes(form.startTime) > MAX_HOURS * 60)
    errors.endTime = `Bookings can be at most ${MAX_HOURS} hours.`

  // Same overlap rule as the server: existing.start < new.end AND existing.end > new.start
  if (!errors.startTime && !errors.endTime && form.startTime && form.endTime) {
    const clash = takenSlots.find((s) => s.startTime < form.endTime && s.endTime > form.startTime)
    if (clash) errors.endTime = `Overlaps a booking from ${clash.startTime} to ${clash.endTime}.`
  }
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
  const [spaces, setSpaces] = useState([])
  const [spacesError, setSpacesError] = useState(null)
  const [takenSlots, setTakenSlots] = useState([])

  // One state object for every field, updated by one shared handleChange
  const [form, setForm] = useState(EMPTY_FORM)
  const [touched, setTouched] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState(null)
  const [booking, setBooking] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // Spaces for the dropdown come from the API
  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/spaces', { signal: controller.signal })
      .then((res) => setSpaces(res.data))
      .catch((err) => {
        if (!isCanceled(err)) setSpacesError(errorMessage(err))
      })
    return () => controller.abort()
  }, [])

  // When a space and date are chosen, show which times are already taken
  useEffect(() => {
    if (!form.spaceId || !form.date) return
    const controller = new AbortController()
    api
      .get('/bookings/availability', {
        params: { spaceId: form.spaceId, date: form.date },
        signal: controller.signal,
      })
      .then((res) => setTakenSlots(res.data))
      .catch(() => setTakenSlots([]))
    return () => controller.abort()
  }, [form.spaceId, form.date, refreshKey])

  const slots = form.spaceId && form.date ? takenSlots : []
  const errors = validate(form, slots)
  const isValid = Object.keys(errors).length === 0
  const showError = (field) => (touched[field] ? errors[field] : undefined)

  // [e.target.name] picks which field to update, so one handler serves them all
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setServerError(null)
  }
  const handleBlur = (e) => setTouched({ ...touched, [e.target.name]: true })

  const handleSubmit = async (e) => {
    e.preventDefault() // stop the browser's full-page reload
    setTouched({ spaceId: true, date: true, startTime: true, endTime: true })
    if (!isValid) return
    setSubmitting(true)
    setServerError(null)
    try {
      const res = await api.post('/bookings', {
        spaceId: Number(form.spaceId),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        ...(form.purpose.trim() && { purpose: form.purpose.trim() }),
      })
      setBooking(res.data)
    } catch (err) {
      // 409 = someone else has that slot (the server's conflict check); refresh the taken times
      setServerError(errorMessage(err))
      if (err.response?.status === 409) setRefreshKey((k) => k + 1)
    } finally {
      setSubmitting(false)
    }
  }

  const heading = (
    <div>
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-stone-900">Book a study space</h1>
      <p className="mt-1 text-stone-500">
        Open {OPENING_TIME}-{CLOSING_TIME} daily. Book up to {MAX_HOURS} hours at a time.
      </p>
    </div>
  )

  if (booking) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        {heading}
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <p className="text-sm font-medium uppercase tracking-wider text-emerald-800">Booking confirmed</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-stone-900">{booking.space.name}</h2>
          <p className="mt-1 text-stone-700">
            {formatDay(booking.date)}, {booking.startTime}-{booking.endTime} (
            {formatDuration(booking.startTime, booking.endTime)})
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_FORM)
                setTouched({})
                setBooking(null)
              }}
              className="rounded-lg bg-emerald-800 px-4 py-2 text-sm text-white hover:bg-emerald-900"
            >
              Book another space
            </button>
            <Link
              to="/my-library"
              className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm text-emerald-900 hover:bg-emerald-50"
            >
              See my bookings
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const selectedSpace = spaces.find((s) => String(s.id) === form.spaceId)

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
        {(serverError || spacesError) && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {serverError ?? `Couldn't load study spaces: ${spacesError}`}
          </p>
        )}

        <FormField
          label="Study space"
          id="spaceId"
          error={showError('spaceId')}
          hint={
            selectedSpace &&
            `${selectedSpace.capacity} ${selectedSpace.capacity === 1 ? 'seat' : 'seats'}${selectedSpace.features ? ` · ${selectedSpace.features}` : ''}`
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
            <option value="">{spaces.length ? 'Select a study space' : 'Loading spaces...'}</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.capacity} {s.capacity === 1 ? 'seat' : 'seats'})
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Date" id="date" error={showError('date')}>
          <input
            type="date"
            id="date"
            name="date"
            min={localDate()}
            value={form.date}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!showError('date')}
            className={inputClass}
          />
        </FormField>

        {form.spaceId && form.date && (
          <div className="rounded-lg bg-stone-50 px-3 py-2 text-sm" aria-live="polite">
            {slots.length === 0 ? (
              <span className="text-emerald-800">Free all day.</span>
            ) : (
              <>
                <span className="text-stone-600">Already booked: </span>
                {slots.map((s) => (
                  <span
                    key={`${s.startTime}-${s.endTime}`}
                    className="mr-1.5 inline-block rounded bg-stone-200 px-1.5 py-0.5 font-mono text-xs text-stone-700"
                  >
                    {s.startTime}-{s.endTime}
                  </span>
                ))}
              </>
            )}
          </div>
        )}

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
          disabled={submitting}
          className="w-full rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:opacity-60"
        >
          {submitting ? 'Booking...' : 'Book this space'}
        </button>
      </form>
    </div>
  )
}

export default SpaceBookingPage
