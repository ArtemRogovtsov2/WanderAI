const COPY = {
  login: {
    title: 'Вход',
    body: 'Личный кабинет появится в следующих версиях. Сейчас маршрут хранится локально в браузере.',
  },
  register: {
    title: 'Регистрация',
    body: 'Создание профиля скоро. Планируйте поездку уже сейчас — анкета ниже не требует аккаунта.',
  },
  profile: {
    title: 'Профиль',
    body: 'После запуска авторизации здесь будут сохранённые маршруты и настройки.',
  },
  about: {
    title: 'О WanderAI',
    body: 'WanderAI помогает собрать маршрут по Кыргызстану: анкета, веб-поиск для фактов и чат с ИИ. Всё работает в браузере; ключи API — на вашей стороне.',
  },
}

export default function AuthSheet({ view, onClose }) {
  if (!view || !COPY[view]) return null
  const cfg = COPY[view]

  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label="Закрыть" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">{cfg.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-600 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
          >
            ✕
          </button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">{cfg.body}</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 py-3 text-sm font-semibold text-white"
        >
          Понятно
        </button>
      </div>
    </div>
  )
}
