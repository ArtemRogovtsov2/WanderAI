import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import TourMatchForm from '../components/tours/TourMatchForm.jsx'
import { useI18n } from '../context/I18nContext.jsx'

export default function TourMatchPage() {
  const { t } = useI18n()
  const m = t.tourMatchPage

  return (
    <>
      <DocumentTitle title={m.title} description={m.description} />
      <div className="wa-page max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300/90">{m.badge}</p>
        <h1 className="wa-h1 mt-3">{m.heading}</h1>
        <p className="wa-lead">{m.lead}</p>
        <div className="mt-10">
          <TourMatchForm />
        </div>
      </div>
    </>
  )
}
