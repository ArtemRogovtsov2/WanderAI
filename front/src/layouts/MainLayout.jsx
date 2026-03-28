import { Outlet } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import PlannerFooter from '../components/planner/PlannerFooter.jsx'
import PlannerNav from '../components/planner/PlannerNav.jsx'
import AuthSheet from '../components/planner/AuthSheet.jsx'
import WelcomeGate, { shouldShowAuthGate, skipAuthGateForSession } from '../components/layout/WelcomeGate.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function MainLayout() {
  const [authView, setAuthView] = useState(null)
  const { isLoggedIn } = useAuth()
  const [showWelcome, setShowWelcome] = useState(() => !isLoggedIn && shouldShowAuthGate())

  useEffect(() => {
    if (isLoggedIn) {
      setShowWelcome(false)
      return
    }
    setShowWelcome(shouldShowAuthGate())
  }, [isLoggedIn])

  const openRegisterTraveler = useCallback(() => {
    setShowWelcome(false)
    setAuthView('register_traveler')
  }, [])

  const openRegisterOrganizer = useCallback(() => {
    setShowWelcome(false)
    setAuthView('register_organizer')
  }, [])

  const openLogin = useCallback(() => {
    setShowWelcome(false)
    setAuthView('login')
  }, [])

  const browseWithoutLogin = useCallback(() => {
    skipAuthGateForSession()
    setShowWelcome(false)
  }, [])

  return (
    <div className="min-h-dvh bg-wa-base text-slate-100">
      <PlannerNav onOpenAuth={setAuthView} />
      <Outlet context={{ setAuthView }} />
      <PlannerFooter onOpenAuth={setAuthView} />
      <AuthSheet view={authView} onClose={() => setAuthView(null)} />
      {showWelcome && !isLoggedIn ? (
        <WelcomeGate
          onLogin={openLogin}
          onRegisterTraveler={openRegisterTraveler}
          onRegisterOrganizer={openRegisterOrganizer}
          onBrowseWithoutLogin={browseWithoutLogin}
        />
      ) : null}
    </div>
  )
}
