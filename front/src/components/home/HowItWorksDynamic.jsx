import { useAuth } from '../../context/AuthContext.jsx'
import { useI18n } from '../../context/I18nContext.jsx'

export default function HowItWorksDynamic() {
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()

  const mode = !isLoggedIn ? 'guest' : user?.role === 'organizer' ? 'organizer' : 'traveler'
  const block = t.homeHowItWorks[mode]

  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-white/10 bg-slate-900/40 py-16 sm:scroll-mt-24 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-center font-display text-2xl font-bold text-white sm:text-3xl">{block.title}</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-slate-400">{block.subtitle}</p>
        <div
          className={`mt-14 grid gap-6 md:grid-cols-2 ${block.steps.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}
        >
          {block.steps.map((x) => (
            <div
              key={x.step}
              className="rounded-2xl border border-white/10 bg-slate-950/60 p-7 shadow-lg ring-1 ring-white/[0.04]"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-emerald-600 text-sm font-bold text-white">
                {x.step}
              </span>
              <h3 className="mt-5 text-lg font-semibold text-white">{x.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">{x.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
