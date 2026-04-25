import { Link } from 'react-router-dom'
import { useI18n } from '../../context/I18nContext.jsx'
import { interpolate } from '../../i18n/dictionaries.js'

export default function PlannerFooter({ onOpenAuth }) {
  const { t } = useI18n()

  const colTitle = 'text-xs font-semibold uppercase tracking-wider text-violet-300/90'
  const a =
    'block text-left text-sm text-slate-400 transition hover:text-emerald-300/95 focus-visible:outline focus-visible:ring-2 focus-visible:ring-emerald-500/40 rounded-sm'

  return (
    <footer id="planner-footer" className="border-t border-white/[0.08] bg-slate-950/90 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className={colTitle}>{t.footer.aboutProject}</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <button type="button" className={a} onClick={() => onOpenAuth?.('about')}>
                  {t.footer.aboutWander}
                </button>
              </li>
              <li>
                <Link to="/catalog" className={a}>
                  {t.nav.catalog}
                </Link>
              </li>
              <li>
                <Link to="/organizers" className={a}>
                  {t.footer.forOrganizers}
                </Link>
              </li>
              <li>
                <span className="text-sm text-slate-600">{t.footer.version}</span>
              </li>
            </ul>
          </div>
          <div>
            <p className={colTitle}>{t.footer.traveler}</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to="/help" className={a}>
                  {t.nav.help}
                </Link>
              </li>
              <li>
                <button type="button" className={a} onClick={() => onOpenAuth?.('login')}>
                  {t.footer.accountLogin}
                </button>
              </li>
            </ul>
          </div>
          <div>
            <p className={colTitle}>{t.footer.legal}</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to="/legal/user-agreement" className={a}>
                  {t.footer.legalUserAgreement}
                </Link>
              </li>
              <li>
                <Link to="/legal/terms" className={a}>
                  {t.footer.legalTerms}
                </Link>
              </li>
              <li>
                <Link to="/legal/privacy" className={a}>
                  {t.footer.legalPrivacy}
                </Link>
              </li>
              <li>
                <Link to="/legal/organizers" className={a}>
                  {t.footer.legalOrganizers}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className={colTitle}>{t.footer.partners}</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link to="/contacts" className={a}>
                  {t.nav.contacts}
                </Link>
              </li>
              <li>
                <a className={a} href="mailto:hello@wanderai.local">
                  {t.footer.contactEmail}
                </a>
              </li>
              <li>
                <span className="text-sm text-slate-600">{t.footer.partnerNote}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-center text-xs text-slate-600 sm:text-left">
            {interpolate(t.footer.copyright, { year: String(new Date().getFullYear()) })}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs text-slate-600">{t.footer.socialSoon}</span>
            <span className="flex gap-2 text-slate-500">
              <span className="rounded-lg border border-slate-700 px-2 py-1 text-xs" aria-hidden>
                TG
              </span>
              <span className="rounded-lg border border-slate-700 px-2 py-1 text-xs" aria-hidden>
                IG
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
