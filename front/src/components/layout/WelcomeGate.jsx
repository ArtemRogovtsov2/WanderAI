import { useI18n } from '../../context/I18nContext.jsx'

const SESSION_SKIP_KEY = 'wa_skip_auth_gate_session'

export function shouldShowAuthGate() {
  try {
    return sessionStorage.getItem(SESSION_SKIP_KEY) !== '1'
  } catch {
    return true
  }
}

export function skipAuthGateForSession() {
  try {
    sessionStorage.setItem(SESSION_SKIP_KEY, '1')
  } catch {
    /* ignore */
  }
}

/**
 * Первый экран: выбор роли и вход. Без «вкладок роли» внутри кабинета — только здесь.
 */
export default function WelcomeGate({ onLogin, onRegisterTraveler, onRegisterOrganizer, onBrowseWithoutLogin }) {
  const { t } = useI18n()
  const w = t.welcomeGate

  return (
    <div
      className="fixed inset-0 z-[250] flex items-center justify-center bg-slate-950/95 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-welcome-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/95 p-6 shadow-2xl sm:p-10">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300/90">{w.badge}</p>
        <h1 id="wa-welcome-title" className="mt-4 text-center font-display text-2xl font-bold text-white sm:text-3xl">
          {w.title}
        </h1>
        <p className="mt-4 text-center text-sm leading-relaxed text-slate-400">{w.lead}</p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onRegisterTraveler}
            className="min-h-[52px] rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-violet-500 hover:to-emerald-500"
          >
            {w.ctaTraveler}
          </button>
          <button
            type="button"
            onClick={onRegisterOrganizer}
            className="min-h-[52px] rounded-2xl border border-violet-500/50 bg-violet-950/40 px-4 py-3 text-sm font-semibold text-violet-100 transition hover:bg-violet-900/50"
          >
            {w.ctaOrganizer}
          </button>
        </div>

        <button
          type="button"
          onClick={onLogin}
          className="mt-4 w-full min-h-[48px] rounded-2xl border border-slate-600 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-800/80"
        >
          {w.ctaLogin}
        </button>

        <button
          type="button"
          onClick={onBrowseWithoutLogin}
          className="mt-4 w-full text-center text-xs text-slate-500 underline decoration-slate-600 underline-offset-2 hover:text-slate-400"
        >
          {w.browseWithoutLogin}
        </button>
      </div>
    </div>
  )
}
