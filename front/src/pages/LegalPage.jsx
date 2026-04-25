import { Link, useParams } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { getLegalContent, LEGAL_DOC_IDS } from '../content/getLegalContent.js'
import { useI18n } from '../context/I18nContext.jsx'

export default function LegalPage() {
  const { docId } = useParams()
  const { t, lang } = useI18n()
  const lp = t.legalPage
  const { meta: LEGAL_DOC_META, sections: LEGAL_SECTIONS } = getLegalContent(lang)

  if (!docId || !LEGAL_DOC_META[docId] || !LEGAL_SECTIONS[docId] || !LEGAL_DOC_IDS.includes(docId)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center text-slate-400">
        <p>{lp.notFound}</p>
        <Link to="/" className="mt-4 inline-block text-emerald-400">
          {lp.backHome}
        </Link>
      </div>
    )
  }

  const meta = LEGAL_DOC_META[docId]
  const sections = LEGAL_SECTIONS[docId]

  return (
    <>
      <DocumentTitle title={`${meta.title} | WanderAI`} description={meta.title} />
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <nav className="text-xs text-slate-500">
          <Link to="/" className="hover:text-slate-300">
            {lp.navHome}
          </Link>
          <span className="mx-2">/</span>
          <span>{lp.navLegal}</span>
        </nav>
        <h1 className="mt-6 font-display text-2xl font-bold text-white sm:text-3xl">{meta.title}</h1>
        <p className="mt-2 text-xs text-slate-500">
          {lp.updated}: {meta.updated}
        </p>
        <div className="prose prose-invert mt-10 max-w-none space-y-8">
          {sections.map((block) => (
            <section key={block.h}>
              <h2 className="text-lg font-semibold text-emerald-200/95">{block.h}</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-400">{block.body}</p>
            </section>
          ))}
        </div>
        <div className="mt-14 border-t border-white/10 pt-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{lp.otherDocs}</p>
          <ul className="mt-3 flex flex-wrap gap-3 text-sm">
            {LEGAL_DOC_IDS.filter((id) => id !== docId).map((id) => (
              <li key={id}>
                <Link to={`/legal/${id}`} className="text-violet-300 hover:underline">
                  {LEGAL_DOC_META[id].title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
