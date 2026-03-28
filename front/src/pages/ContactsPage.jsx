import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_CONTACTS } from '../content/seoCopy.js'
import { useI18n } from '../context/I18nContext.jsx'

export default function ContactsPage() {
  const { t } = useI18n()
  const c = t.contactsPage

  return (
    <>
      <DocumentTitle title={SEO_CONTACTS.title} description={SEO_CONTACTS.description} />
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <h1 className="font-display text-2xl font-bold text-white">{c.title}</h1>
        <p className="mt-4 text-sm text-slate-400">{c.lead}</p>
        <ul className="mt-10 space-y-4 text-sm text-slate-300">
          <li>
            <span className="text-slate-500">{c.emailLabel}</span>{' '}
            <a href={`mailto:${c.email}`} className="text-emerald-400 hover:underline">
              {c.email}
            </a>
          </li>
          <li>
            <span className="text-slate-500">{c.phoneLabel}</span> {c.phone}
          </li>
          <li>
            <span className="text-slate-500">{c.hoursLabel}</span> {c.hours}
          </li>
        </ul>
      </div>
    </>
  )
}
