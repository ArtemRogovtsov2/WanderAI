function scrollToForm() {
  document.getElementById('planner-form')?.scrollIntoView({ behavior: 'smooth' })
}

export default function PlannerFooter({ lang, onLangChange, onOpenAuth }) {
  const colTitle = 'text-xs font-semibold uppercase tracking-wider text-violet-300/90'
  const a =
    'block text-left text-sm text-slate-400 transition hover:text-emerald-300/95 focus-visible:outline focus-visible:ring-2 focus-visible:ring-emerald-500/40 rounded-sm'

  return (
    <footer id="planner-footer" className="border-t border-white/10 bg-slate-950/90">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className={colTitle}>О проекте</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <button type="button" className={a} onClick={() => onOpenAuth?.('about')}>
                  О WanderAI
                </button>
              </li>
              <li>
                <button type="button" className={a} onClick={() => scrollToForm()}>
                  Построить маршрут
                </button>
              </li>
              <li>
                <span className="text-sm text-slate-600">Версия MVP · ИИ + карта</span>
              </li>
            </ul>
          </div>
          <div>
            <p className={colTitle}>Путешественнику</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <button type="button" className={a} onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
                  Как это работает
                </button>
              </li>
              <li>
                <button type="button" className={a} onClick={() => document.getElementById('destinations')?.scrollIntoView({ behavior: 'smooth' })}>
                  Идеи маршрутов
                </button>
              </li>
              <li>
                <button type="button" className={a} onClick={() => onOpenAuth?.('login')}>
                  Вход в аккаунт
                </button>
              </li>
            </ul>
          </div>
          <div>
            <p className={colTitle}>Регионы</p>
            <ul className="mt-4 space-y-2.5">
              {['Иссык-Куль', 'Нарын', 'Ош', 'Баткен', 'Чуй'].map((r) => (
                <li key={r}>
                  <span className="text-sm text-slate-500">{r}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={colTitle}>Партнёрам</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a className={a} href="mailto:hello@wanderai.local">
                  Связаться по почте
                </a>
              </li>
              <li>
                <span className="text-sm text-slate-600">API-ключи настраиваются в .env</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-center text-xs text-slate-600 sm:text-left">
            © {new Date().getFullYear()} WanderAI · Кыргызстан · бюджеты в KGS
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs text-slate-600">Мы в сети (скоро):</span>
            <span className="flex gap-2 text-slate-500">
              <span className="rounded-lg border border-slate-700 px-2 py-1 text-xs" aria-hidden>
                TG
              </span>
              <span className="rounded-lg border border-slate-700 px-2 py-1 text-xs" aria-hidden>
                IG
              </span>
            </span>
            <div className="flex items-center gap-1 rounded-xl border border-slate-700 p-1">
              {[
                { code: 'ru', label: 'RU' },
                { code: 'ky', label: 'KY' },
                { code: 'en', label: 'EN' },
              ].map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onLangChange(l.code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    lang === l.code ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
