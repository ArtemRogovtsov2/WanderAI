import { Navigate } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_ORGANIZER_AI } from '../content/seoCopy.js'
import OrganizerAIChat from '../components/tours/OrganizerAIChat.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../context/I18nContext.jsx'

export default function OrganizerAIPage() {
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()
  const p = t.organizerAiPage

  if (!isLoggedIn || user?.role !== 'organizer') {
    return <Navigate to="/organizers" replace />
  }

  return (
    <>
      <DocumentTitle title={SEO_ORGANIZER_AI.title} description={SEO_ORGANIZER_AI.description} />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-2xl font-bold text-white">{p.title}</h1>
        <p className="mt-2 text-sm text-slate-400">{p.lead}</p>
        <div className="mt-8">
          <OrganizerAIChat />
        </div>
      </div>
    </>
  )
}
