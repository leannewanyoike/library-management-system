import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Renders its children only when a JWT is present; otherwise sends the user to /login.
// This only protects the UI - the API's JwtAuthGuard is what actually protects data.
function ProtectedRoute({ children }) {
  const { token } = useAuth()
  const location = useLocation()

  if (!token) {
    // Remember where they were heading so LoginPage can send them back afterwards
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}

export default ProtectedRoute
