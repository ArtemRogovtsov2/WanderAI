import { useMemo, useState } from 'react'
import TripDateRangePicker from '../TripDateRangePicker.jsx'
import {
  DEFAULT_TRIP_DAYS,
  addDaysIso,
  daysInclusive,
  formatDateRangeForLang,
  toIsoFromDate,
} from '../../utils/tripDates.js'
import { COLLAGE } from './plannerMedia.js'
import { useI18n } from '../../context/I18nContext.jsx'
import { interpolate } from '../../i18n/dictionaries.js'
import { tripDayWord } from '../../i18n/pluralDay.js'

function startOfNextMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1, 12, 0, 0)
}

function applySeasonPreset(key) {
  const now = new Date()
  let y = now.getFullYear()

  const setRange = (month0, dayStart, dayEndSpan) => {
    let start = new Date(y, month0, dayStart, 12, 0, 0)
    if (start < now) start = new Date(y + 1, month0, dayStart, 12, 0, 0)
    const isoStart = toIsoFromDate(start)
    const isoEnd = addDaysIso(isoStart, dayEndSpan)
    return { startDate: isoStart, endDate: isoEnd }
  }

  switch (key) {
    case 'summer':
      return setRange(5, 20, 9)
    case 'autumn':
      return setRange(8, 15, 9)
    case 'winter':
      return setRange(11, 25, 10)
    case 'spring':
      return setRange(2, 20, 7)
    default:
      return { startDate: '', endDate: '' }
  }
}

export default function PlannerForm({ onSubmit }) {
  const { t, lang } = useI18n()
  const pf = t.plannerForm

  const [city, setCity] = useState('')
  const [cityOpen, setCityOpen] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [durationTab, setDurationTab] = useState('d47')
  const [budgetId, setBudgetId] = useState('standard')
  const [companionId, setCompanionId] = useState('solo')
  const [interests, setInterests] = useState(() => new Set(['nature_lakes', 'city_bishkek_osh']))
  const [diet, setDiet] = useState(() => new Set())
  const [dietOther, setDietOther] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const suggest = pf.suggestDestination
  const regionSuggestions = useMemo(() => {
    const base = [...pf.regions, suggest]
    const f = city.trim().toLowerCase()
    if (!f) return base
    return base.filter((r) => r.toLowerCase().includes(f))
  }, [city, pf.regions, suggest])

  const tripLengthDays =
    startDate && endDate && endDate >= startDate ? daysInclusive(startDate, endDate) : 0

  function pickRegion(value) {
    setCity(value)
    setCityOpen(false)
  }

  function applyDurationTab(tabId) {
    setDurationTab(tabId)
    const tab = pf.durationTabs.find((x) => x.id === tabId) || pf.durationTabs[1]
    const span = Math.min(tab.span, 21)
    if (!startDate) {
      const start = startOfNextMonth()
      const iso = toIsoFromDate(start)
      setStartDate(iso)
      setEndDate(addDaysIso(iso, span - 1))
      return
    }
    setEndDate(addDaysIso(startDate, span - 1))
  }

  function toggleInterest(id) {
    setInterests((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  function toggleDiet(id) {
    setDiet((prev) => {
      const n = new Set(prev)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const c = city.trim()
    if (!c || !startDate || !endDate || endDate < startDate || tripLengthDays < 1) return

    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 500))

    const b = pf.budget.find((x) => x.id === budgetId) || pf.budget[1]
    const comp = pf.companions.find((x) => x.id === companionId) || pf.companions[0]
    const labels = pf.interests.filter((i) => interests.has(i.id)).map((i) => i.label)
    const dietaryLabels = pf.dietary.filter((d) => diet.has(d.id)).map((d) => d.label)
    if (dietOther.trim()) dietaryLabels.push(`${pf.dietOtherPrefix}: ${dietOther.trim()}`)
    const dietarySummary =
      dietaryLabels.length > 0 ? dietaryLabels.join(', ') : pf.noDiet

    const roughTotal = String(Math.min(999999, Math.round(b.midKgs * tripLengthDays)))

    onSubmit({
      city: c,
      dates: formatDateRangeForLang(startDate, endDate, lang),
      days: tripLengthDays,
      budgetTier: budgetId,
      budgetHint: `${b.title} (${b.range}): ${b.hint}`,
      budget: roughTotal,
      companions: companionId,
      companionsLabel: `${comp.label} (${comp.sub})`,
      activityIds: [...interests],
      activityLabels: labels,
      dietary: dietaryLabels,
      dietarySummary,
      interests:
        labels.length > 0 ? labels.join(', ') : pf.defaultInterests,
    })
  }

  const canSubmit =
    city.trim().length > 0 && Boolean(startDate && endDate && endDate >= startDate && tripLengthDays >= 1)

  const groupedInterests = useMemo(() => {
    const g = {}
    for (const i of pf.interests) {
      if (!g[i.group]) g[i.group] = []
      g[i.group].push(i)
    }
    return g
  }, [pf.interests])

  return (
    <div className="grid gap-10 lg:grid-cols-5 lg:gap-12 lg:items-start">
      <form
        id="planner-form"
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-slate-900/75 p-6 shadow-2xl shadow-black/40 ring-1 ring-white/[0.06] backdrop-blur-md sm:p-9 lg:col-span-3"
      >
        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{pf.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">{pf.subtitle}</p>

        <div className="mt-10 space-y-10">
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">{pf.whereTitle}</h3>
            <p className="text-sm text-slate-400">{pf.whereHint}</p>
            <div className="relative">
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value)
                  setCityOpen(true)
                }}
                onFocus={() => setCityOpen(true)}
                onBlur={() => setTimeout(() => setCityOpen(false), 180)}
                placeholder={pf.wherePlaceholder}
                className="min-h-[52px] w-full rounded-2xl border border-slate-600 bg-slate-950/80 px-4 py-3 text-base text-slate-100 outline-none ring-emerald-500/20 focus:border-violet-500/60 focus:ring-2"
                autoComplete="off"
                aria-expanded={cityOpen}
                aria-controls="region-suggestions"
              />
              {cityOpen && regionSuggestions.length > 0 ? (
                <ul
                  id="region-suggestions"
                  className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-slate-600 bg-slate-950 py-1 shadow-xl"
                  role="listbox"
                >
                  {regionSuggestions.map((r) => (
                    <li key={r}>
                      <button
                        type="button"
                        className="w-full px-4 py-2.5 text-left text-sm text-slate-200 hover:bg-slate-800"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickRegion(r)}
                      >
                        {r}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              {interpolate(pf.whereFooter, { suggest })}
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">{pf.whenTitle}</h3>
            <p className="text-sm text-slate-400">{pf.whenHint}</p>
            <div className="flex flex-wrap gap-2">
              {pf.seasons.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    const { startDate: sd, endDate: ed } = applySeasonPreset(s.id)
                    setStartDate(sd)
                    setEndDate(ed)
                  }}
                  className="rounded-full border border-slate-600 bg-slate-950/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-violet-500/50 hover:text-white sm:text-sm"
                >
                  {s.label}
                </button>
              ))}
            </div>
            <TripDateRangePicker
              startDate={startDate}
              endDate={endDate}
              defaultSpanDays={DEFAULT_TRIP_DAYS}
              onRangeChange={(s, e) => {
                setStartDate(s)
                setEndDate(e)
              }}
            />
            <p className="text-xs leading-relaxed text-slate-500">{pf.whenFooter}</p>
          </section>

          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">{pf.daysTitle}</h3>
            <p
              className="text-xs text-slate-500 [&_strong]:text-slate-400"
              dangerouslySetInnerHTML={{ __html: pf.daysIntro }}
            />
            <div className="flex flex-wrap gap-2">
              {pf.durationTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => applyDurationTab(tab.id)}
                  className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    durationTab === tab.id
                      ? 'border-emerald-500/70 bg-emerald-950/40 text-white ring-2 ring-violet-500/25'
                      : 'border-slate-600 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {startDate && endDate ? (
              <p
                className="text-sm text-emerald-300/90 [&_strong]:text-emerald-200"
                dangerouslySetInnerHTML={{
                  __html: interpolate(pf.daysSelected, {
                    n: String(tripLengthDays),
                    word: tripDayWord(tripLengthDays, lang, pf),
                  }),
                }}
              />
            ) : null}
          </section>

          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">{pf.budgetTitle}</h3>
            <p className="text-sm text-slate-400">{pf.budgetHint}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {pf.budget.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBudgetId(b.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    budgetId === b.id
                      ? 'border-violet-500/60 bg-violet-950/30 ring-2 ring-emerald-500/20'
                      : 'border-slate-600 bg-slate-950/50 hover:border-slate-500'
                  }`}
                >
                  <p className="font-semibold text-white">{b.title}</p>
                  <p className="mt-1 text-sm text-emerald-200/90">{b.range}</p>
                  <p className="mt-2 text-xs text-slate-500">{b.hint}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">{pf.companionTitle}</h3>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {pf.companions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCompanionId(c.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    companionId === c.id
                      ? 'border-emerald-500/70 bg-emerald-950/25 ring-2 ring-violet-500/20'
                      : 'border-slate-600 bg-slate-950/50 hover:border-slate-500'
                  }`}
                >
                  <span className="text-2xl" aria-hidden>
                    {c.icon}
                  </span>
                  <p className="mt-2 font-medium text-white">{c.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{c.sub}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-white">{pf.interestsTitle}</h3>
              <p className="mt-1 text-sm text-slate-400">{pf.interestsHint}</p>
            </div>
            {Object.entries(groupedInterests).map(([group, items]) => (
              <div key={group}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-violet-300/80">{group}</p>
                <div className="flex flex-wrap gap-2">
                  {items.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => toggleInterest(i.id)}
                      className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition ${
                        interests.has(i.id)
                          ? 'border-emerald-500/70 bg-emerald-950/35 text-emerald-50'
                          : 'border-slate-600 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      <span aria-hidden>{i.icon}</span>
                      {i.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">{pf.dietTitle}</h3>
            <div className="flex flex-wrap gap-2">
              {pf.dietary.map((d) => (
                <label
                  key={d.id}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${
                    diet.has(d.id)
                      ? 'border-violet-500/60 bg-violet-950/30 text-white'
                      : 'border-slate-600 text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={diet.has(d.id)}
                    onChange={() => toggleDiet(d.id)}
                    className="h-4 w-4 rounded border-slate-500 text-emerald-600"
                  />
                  {d.label}
                </label>
              ))}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">{pf.dietOtherLabel}</label>
              <input
                type="text"
                value={dietOther}
                onChange={(e) => setDietOther(e.target.value)}
                placeholder={pf.dietOtherPlaceholder}
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-emerald-500/15"
              />
            </div>
          </section>
        </div>

        <div className="mt-10">
          <button
            type="submit"
            disabled={!canSubmit || submitting}
            className="min-h-[56px] w-full rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 py-4 text-base font-semibold text-white shadow-lg shadow-violet-950/35 transition hover:from-violet-500 hover:to-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting ? pf.submitting : pf.submit}
          </button>
          {submitting ? (
            <p className="mt-3 text-center text-sm text-slate-400">{pf.submitWait}</p>
          ) : (
            <p className="mt-2 text-center text-xs text-slate-600">{pf.submitNote}</p>
          )}
        </div>
      </form>

      <aside className="space-y-5 lg:col-span-2">
        <p className="text-sm font-medium tracking-wide text-slate-400">{pf.collageLabel}</p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          {COLLAGE.map((c) => {
            const cap = t.collage[c.slug]
            if (!cap) return null
            return (
              <figure
                key={c.slug}
                className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/50 shadow-lg"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-800">
                  <img src={c.src} alt="" className="h-full w-full object-cover" loading="lazy" />
                </div>
                <figcaption className="px-4 py-3">
                  <p className="font-semibold text-white">{cap.title}</p>
                  <p className="text-xs leading-relaxed text-slate-400">{cap.caption}</p>
                </figcaption>
              </figure>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
