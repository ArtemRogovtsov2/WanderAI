import { Link } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { trackWanderEvent } from '../utils/analytics'
import { useEffect } from 'react'

export default function SafeDealPage() {
  const { t } = useI18n()
  const s = t.safeDealPage

  useEffect(() => {
    trackWanderEvent('wander_page_view', { page: 'safe_deal' })
  }, [])

  return (
    <>
      <DocumentTitle title={s.title} description={s.description} />
      <div className="wa-page max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/90">{s.badge}</p>
        <h1 className="wa-h1 mt-3">{s.heading}</h1>
        <p className="wa-lead">{s.lead}</p>
        <ol className="mt-8 list-decimal space-y-4 pl-5 text-sm text-slate-300">
          {s.steps.map((item) => (
            <li key={item.h}>
              <span className="font-medium text-white">{item.h}</span>
              <p className="mt-1.5 text-slate-400">{item.body}</p>
            </li>
          ))}
        </ol>
        {s.roadmapHeading && s.roadmapItems?.length ? (
          <div className="mt-10">
            <h2 className="text-sm font-semibold text-white">{s.roadmapHeading}</h2>
            {s.roadmapIntro ? <p className="mt-2 text-sm text-slate-400">{s.roadmapIntro}</p> : null}
            <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm text-slate-300">
              {s.roadmapItems.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            {s.roadmapFootnote ? (
              <p className="mt-4 text-xs text-slate-500">{s.roadmapFootnote}</p>
            ) : null}
          </div>
        ) : null}
        <div className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4 text-sm text-amber-100/90">
          {s.escrowNote}
        </div>
        <p className="mt-6 text-sm text-slate-500">{s.legalRef}</p>
        <Link to="/catalog" className="mt-8 inline-block text-teal-400 hover:underline">
          {s.toCatalog}
        </Link>
      </div>
    </>
  )
}
