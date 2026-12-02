import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../api/client.js'
import AuthCard from '../components/AuthCard.jsx'
import FormField, { inputClass } from '../components/FormField.jsx'
import { useAuth } from '../context/AuthContext.jsx'

// Live checks that mirror the API's RegisterDto rules
function validate({ name, email, password, confirmPassword }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Please enter your name.'
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Please enter a valid email address.'
  if (password.length < 8) errors.password = 'Use at least 8 characters.'
  if (confirmPassword !== password) errors.confirmPassword = "Passwords don't match."
  return errors
}

function RegisterPage() {
  const { saveSession, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname ?? '/'

  // Controlled form: one state object, one handleChange for every field
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [touched, setTouched] = useState({})
  const [serverError, setServerError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const errors = validate(formData)
  const isValid = Object.keys(errors).length === 0
  const showError = (field) => (touched[field] ? errors[field] : undefined)

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value })
  const handleBlur = (e) => setTouched({ ...touched, [e.target.name]: true })

  const handleSubmit = async (e) => {
    e.preventDefault() // stop the browser's full-page reload
    setTouched({ name: true, email: true, password: true, confirmPassword: true })
    if (!isValid) return
    setServerError(null)
    setSubmitting(true)
    try {
      const res = await api.post('/auth/register', {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      })
      // Registering also logs you in: store the returned JWT (saveSession -> localStorage)
      saveSession(res.data.accessToken, res.data.user)
      navigate(from, { replace: true })
    } catch (err) {
      setServerError(
        err.response?.status === 429
          ? 'Too many attempts. Please wait a minute and try again.'
          : errorMessage(err),
      )
      setSubmitting(false)
    }
  }

  if (isAuthenticated && !submitting) return <Navigate to={from} replace />

  const field = (name, label, type, autoComplete, hint) => (
    <FormField label={label} id={name} error={showError(name)} hint={hint}>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={formData[name]}
        onChange={handleChange}
        onBlur={handleBlur}
        aria-invalid={!!showError(name)}
        className={inputClass}
      />
    </FormField>
  )

  return (
    <AuthCard
      title="Create an account"
      subtitle="Save books, request borrows and book study spaces."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-medium text-emerald-800 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {serverError}
          </p>
        )}
        {field('name', 'Full name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', 'new-password', 'At least 8 characters.')}
        {field('confirmPassword', 'Confirm password', 'password', 'new-password')}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthCard>
  )
}

export default RegisterPage
