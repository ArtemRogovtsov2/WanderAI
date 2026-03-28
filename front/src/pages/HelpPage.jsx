import { Link } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_HELP } from '../content/seoCopy.js'
import { useI18n } from '../context/I18nContext.jsx'

export default function HelpPage() {
  const { t } = useI18n()
  const h = t.helpPage

  return (
    <>
      <DocumentTitle title={SEO_HELP.title} description={SEO_HELP.description} />
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-2xl font-bold text-white">{h.title}</h1>
        <p className="mt-4 text-sm text-slate-400">{h.lead}</p>
        <dl className="mt-10 space-y-8">
          {h.faq.map((item) => (
            <div key={item.q}>
              <dt className="font-semibold text-white">{item.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-slate-400">{item.a}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-12 text-sm text-slate-500">
          {h.legalPrefix}{' '}
          <Link to="/legal/user-agreement" className="text-emerald-400 hover:underline">
            {h.legalLink}
          </Link>
        </p>
      </div>
    </>
  )
}
