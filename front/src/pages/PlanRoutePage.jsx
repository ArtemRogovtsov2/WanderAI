import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import PlanShell from '../components/PlanShell.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useTrip } from '../context/TripContext.jsx'
import { clearHidePlanDayViewFlag, shouldHidePlanDayView } from '../utils/wanderaiPersist.js'

export default function PlanRoutePage() {
  const { user, isLoggedIn } = useAuth()
  if (!isLoggedIn || user?.role !== 'organizer') return <Navigate to="/" replace />

  const { trip, clearTrip } = useTrip()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preferMapTab = searchParams.get('tab') === 'map'

  if (!trip?.city) {
    return <Navigate to="/planner" replace />
  }

  const hideDayPlanBlock = shouldHidePlanDayView()

  return (
    <div className="wa-page-enter min-h-dvh">
      <PlanShell
        trip={trip}
        hideDayPlanBlock={hideDayPlanBlock}
        preferMapTab={preferMapTab}
        onBack={() => {
          clearHidePlanDayViewFlag()
          clearTrip()
          navigate('/', { replace: true })
        }}
      />
    </div>
  )
}
