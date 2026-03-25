function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function PlannerNav({ onLogin, onRegister, onProfile }) {
  const link =
    'rounded-lg px-2 py-1.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white'

  return (
    <header className="sticky top-0 z-[100] border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => scrollToId('planner-top')}
          className="flex min-w-0 items-center gap-2 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-emerald-600 text-sm font-bold text-white">
            W
          </span>
          <span className="truncate font-semibold text-white">WanderAI</span>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Основное меню">
          <button type="button" className={link} onClick={() => scrollToId('how-it-works')}>
            Как это работает
          </button>
          <button type="button" className={link} onClick={() => scrollToId('destinations')}>
            Популярные маршруты
          </button>
          <button type="button" className={link} onClick={() => scrollToId('about-kyrgyzstan')}>
            О Кыргызстане
          </button>
          <button type="button" className={link} onClick={() => scrollToId('blog')}>
            Блог
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onLogin}
            className="rounded-xl border border-slate-600 px-3 py-2 text-sm font-medium text-slate-200 hover:border-emerald-500/40 hover:bg-slate-800/80"
          >
            Вход
          </button>
          <button
            type="button"
            onClick={onRegister}
            className="hidden rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-md sm:inline"
          >
            Регистрация
          </button>
          <button
            type="button"
            onClick={onProfile}
            className="rounded-xl border border-slate-600 p-2 text-slate-300 hover:bg-slate-800 sm:px-3"
            aria-label="Профиль"
            title="Профиль"
          >
            <span className="text-lg leading-none">👤</span>
          </button>
        </div>
      </div>
    </header>
  )
}
