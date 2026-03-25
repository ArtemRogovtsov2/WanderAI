import { useState } from 'react'
import AuthSheet from './AuthSheet.jsx'
import PlannerFooter from './PlannerFooter.jsx'
import PlannerForm from './PlannerForm.jsx'
import PlannerNav from './PlannerNav.jsx'
import { DESTINATIONS, HERO_IMAGE, REGISTRATION_BG } from './plannerMedia.js'

function scrollToForm() {
  document.getElementById('planner-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function PlannerPage({ onPlanReady }) {
  const [authView, setAuthView] = useState(null)
  const [lang, setLang] = useState('ru')

  return (
    <div id="planner-top" className="relative min-h-dvh bg-slate-950 text-slate-100">
      <PlannerNav
        onLogin={() => setAuthView('login')}
        onRegister={() => setAuthView('register')}
        onProfile={() => setAuthView('profile')}
      />

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt=""
            className="h-full w-full object-cover object-center"
            loading="eager"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-slate-950"
            aria-hidden
          />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 pb-24 pt-16 text-center sm:px-6 sm:pb-28 sm:pt-24">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300/90 sm:text-sm">
            Кыргызстан · ИИ и карта
          </p>
          <h1 className="mt-5 text-balance text-3xl font-bold leading-tight text-white sm:text-5xl md:text-[2.75rem] md:leading-[1.15]">
            Расскажи о своих планах — WanderAI построит идеальный маршрут по Кыргызстану
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-slate-200/90 sm:text-lg">
            Введи всего несколько деталей: куда хочешь, когда, с кем и сколько планируешь потратить. Искусственный
            интеллект подберёт персональный маршрут с учётом сезона, бюджета в сомах и твоих интересов — от озёр
            Иссык-Куля до горных вершин Тянь-Шаня.
          </p>
          <button
            type="button"
            onClick={scrollToForm}
            className="mt-10 min-h-[56px] rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-10 py-3.5 text-base font-semibold text-white shadow-xl shadow-violet-950/40 transition hover:from-violet-500 hover:to-emerald-500 active:scale-[0.98]"
          >
            Начать планировать
          </button>
        </div>
      </section>

      {/* Форма + коллаж */}
      <section className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <PlannerForm onSubmit={onPlanReady} />
      </section>

      {/* Как это работает */}
      <section id="how-it-works" className="border-y border-white/10 bg-slate-900/40 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">Как это работает</h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-400">
            Три шага — и у тебя живой план с картой и перепиской с гидом-ИИ
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '1',
                title: 'Заполни анкету',
                text: 'Регион, даты, бюджет на день в сомах, компания и интересы — без канцелярита, как с другом.',
              },
              {
                step: '2',
                title: 'AI анализирует',
                text: 'Подтягиваем свежие сниппеты из сети, учитываем сезон и твои пожелания по питанию.',
              },
              {
                step: '3',
                title: 'Получаешь маршрут',
                text: 'Структурированный план по дням, точки на OpenStreetMap и чат, чтобы уточнить детали.',
              },
            ].map((x) => (
              <div
                key={x.step}
                className="rounded-2xl border border-white/10 bg-slate-950/60 p-6 shadow-lg ring-1 ring-white/[0.04]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-emerald-600 text-sm font-bold text-white">
                  {x.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-white">{x.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{x.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Популярные направления */}
      <section id="destinations" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Популярные направления</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            От озёр до древних караван-сараев — черпай идеи и добавляй своё в анкете выше
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {DESTINATIONS.map((d) => (
              <article
                key={d.slug}
                className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/50 shadow-md transition hover:border-violet-500/30"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-800">
                  <img src={d.img} alt="" className="h-full w-full object-cover" loading="lazy" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-white">{d.title}</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {d.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-slate-600/80 px-2 py-0.5 text-[11px] text-slate-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">{d.blurb}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* О Кыргызстане */}
      <section id="about-kyrgyzstan" className="border-t border-white/10 bg-slate-900/35 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">О Кыргызстане</h2>
          <p className="mt-6 text-left text-sm leading-relaxed text-slate-400 sm:text-base">
            Страна гор, jailoo и тёплого гостеприимства: удобно сочетать столицу, южный Ош и высокогорные маршруты.
            Летом культ Иссык-Куля и перевалов, осенью — золотые долины; зимой — горнолыжка и чаны. В сомах
            планировать проще всего: ориентируйся на наши подсказки в ответе ИИ и всегда перепроверяй цены на месте.
          </p>
        </div>
      </section>

      {/* Блог (заглушка) */}
      <section id="blog" className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-xl font-bold text-white sm:text-2xl">Блог</h2>
          <p className="mt-3 text-sm text-slate-500">
            Скоро — заметки о маршрутах, сезонах и лайфхаках для путешественников. Пока загляни в раздел «Популярные
            направления» или сразу заполни анкету.
          </p>
          <button
            type="button"
            onClick={scrollToForm}
            className="mt-6 rounded-xl border border-violet-500/50 px-5 py-2.5 text-sm font-medium text-violet-200 transition hover:bg-violet-950/40"
          >
            К форме планировщика
          </button>
        </div>
      </section>

      {/* CTA регистрация */}
      <section className="relative mx-4 mb-4 overflow-hidden rounded-3xl border border-white/10 sm:mx-6">
        <img src={REGISTRATION_BG} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-violet-950/60" />
        <div className="relative px-6 py-14 text-center sm:px-10 sm:py-16">
          <h2 className="text-2xl font-bold text-white sm:text-3xl">Создай профиль — сохраняй маршруты</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-slate-300">
            Скоро можно будет синхронизировать планы между устройствами. Уже сейчас маршрут сохраняется в этом
            браузере.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setAuthView('register')}
              className="min-h-[48px] w-full max-w-xs rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 sm:w-auto"
            >
              Создать профиль бесплатно
            </button>
            <button
              type="button"
              onClick={() => setAuthView('login')}
              className="min-h-[48px] w-full max-w-xs rounded-2xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
            >
              Войти
            </button>
          </div>
        </div>
      </section>

      <PlannerFooter lang={lang} onLangChange={setLang} onOpenAuth={setAuthView} />

      <AuthSheet view={authView} onClose={() => setAuthView(null)} />
    </div>
  )
}
