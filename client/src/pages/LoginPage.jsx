import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../api/client.js'
import AuthCard from '../components/AuthCard.jsx'
import FormField, { inputClass } from '../components/FormField.jsx'
import { useAuth } from '../context/AuthContext.jsx'

function LoginPage() {
  const { saveSession, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Where ProtectedRoute was sending the user before it redirected here
  const from = location.state?.from?.pathname ?? '/'

  // Controlled form: React state is the single source of truth for every field
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault() // stop the browser's full-page reload
    setError(null)
    setSubmitting(true)
    try {
      const res = await api.post('/auth/login', {
        email: formData.email.trim(),
        password: formData.password,
      })
      // Store the returned JWT (saveSession puts it in localStorage and on every request)
      saveSession(res.data.accessToken, res.data.user)
      navigate(from, { replace: true })
    } catch (err) {
      setError(
        err.response?.status === 429
          ? 'Too many attempts. Please wait a minute and try again.'
          : errorMessage(err),
      )
      setSubmitting(false)
    }
  }

  if (isAuthenticated && !submitting) return <Navigate to={from} replace />

  return (
    <AuthCard
      title="Welcome back"
      subtitle={from !== '/' ? 'Log in to continue to that page.' : 'Log in to your library account.'}
      footer={
        <>
          New here?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-medium text-emerald-800 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}
        <FormField label="Email" id="email">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            className={inputClass}
          />
        </FormField>
        <FormField label="Password" id="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={formData.password}
            onChange={handleChange}
            className={inputClass}
          />
        </FormField>
        <button
          type="submit"
          disabled={submitting || !formData.email || !formData.password}
          className="w-full rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </AuthCard>
  )
}

export default LoginPage
