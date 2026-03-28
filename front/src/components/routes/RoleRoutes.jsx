import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

export function OrganizerOnly({ children }) {
  const { isLoggedIn, user } = useAuth()
  if (!isLoggedIn) return <Navigate to="/" replace />
  if (user?.role !== 'organizer') return <Navigate to="/" replace />
  return children
}

/** Только авторизованный путешественник (не организатор). */
export function TravelerOnly({ children }) {
  const { isLoggedIn, user } = useAuth()
  if (!isLoggedIn) return <Navigate to="/" replace />
  if (user?.role !== 'traveler') return <Navigate to="/" replace />
  return children
}
