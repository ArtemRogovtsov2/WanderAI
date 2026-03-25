import { useEffect, useState } from 'react'
import PlannerPage from './components/planner/PlannerPage.jsx'
import PlanShell from './components/PlanShell.jsx'
import { clearAllForTrip, loadPersistedApp, savePersistedApp } from './utils/wanderaiPersist.js'

function readInitialPlan() {
  const trip = loadPersistedApp()
  return trip ? { phase: 'plan', trip } : { phase: 'landing', trip: null }
}

export default function App() {
  const initial = readInitialPlan()
  const [phase, setPhase] = useState(initial.phase)
  const [trip, setTrip] = useState(initial.trip)

  useEffect(() => {
    if (phase === 'plan' && trip) savePersistedApp(trip)
  }, [phase, trip])

  if (phase === 'plan' && trip) {
    return (
      <div className="wa-page-enter min-h-dvh">
        <PlanShell
          trip={trip}
          onBack={() => {
            clearAllForTrip(trip)
            setTrip(null)
            setPhase('landing')
          }}
        />
      </div>
    )
  }

  return (
    <div className="wa-page-enter min-h-dvh">
      <PlannerPage
        onPlanReady={(t) => {
          setTrip(t)
          setPhase('plan')
        }}
      />
    </div>
  )
}
