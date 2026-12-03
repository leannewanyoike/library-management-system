import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Renders its children only when a JWT is present; otherwise sends the user to /login.
// This only protects the UI - the API's JwtAuthGuard is what actually protects data.
// Pass role="LIBRARIAN" to also require that role (e.g. for the admin pages).
function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth()
  const location = useLocation()

  if (!token) {
    // Remember where they were heading so LoginPage can send them back afterwards
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (role && userRole !== role) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="font-serif text-2xl font-semibold text-stone-900">Librarians only</h1>
        <p className="mt-2 text-stone-500">Your account doesn't have access to this page.</p>
      </div>
    )
  }

  return children
}

export default ProtectedRoute
