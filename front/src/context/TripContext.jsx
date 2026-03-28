import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  clearAllForTrip,
  loadPersistedApp,
  savePersistedApp,
} from '../utils/wanderaiPersist.js'

const TripContext = createContext(null)

export function TripProvider({ children }) {
  const [trip, setTripState] = useState(() => loadPersistedApp())

  useEffect(() => {
    if (trip) savePersistedApp(trip)
  }, [trip])

  const setTrip = useCallback((next) => {
    setTripState(next)
  }, [])

  const clearTrip = useCallback(() => {
    setTripState((prev) => {
      clearAllForTrip(prev)
      return null
    })
  }, [])

  const value = useMemo(
    () => ({
      trip,
      setTrip,
      clearTrip,
      hasTrip: Boolean(trip?.city),
    }),
    [trip, setTrip, clearTrip]
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}

export function useTrip() {
  const ctx = useContext(TripContext)
  if (!ctx) throw new Error('useTrip must be used within TripProvider')
  return ctx
}
