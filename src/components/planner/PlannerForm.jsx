import { useMemo, useState } from 'react'
import TripDateRangePicker from '../TripDateRangePicker.jsx'
import {
  DEFAULT_TRIP_DAYS,
  addDaysIso,
  daysInclusive,
  formatRuDateRange,
  toIsoFromDate,
} from '../../utils/tripDates.js'
import { COLLAGE } from './plannerMedia.js'

const REGION_OPTIONS = [
  'Бишкек',
  'Ош',
  'Иссык-Кульская область',
  'Нарынская область',
  'Джалал-Абадская область',
  'Баткенская область',
  'Таласская область',
  'Чуйская область',
]

export const SUGGEST_DESTINATION = 'Предложи мне — по сезону и интересам'

const BUDGET_PER_DAY = [
  {
    id: 'economy',
    title: 'Эконом',
    range: 'до 5 000 сом/день',
    hint: 'Общественный транспорт, простые кафе, хостелы',
    midKgs: 3500,
  },
  {
    id: 'standard',
    title: 'Стандарт',
    range: '5 000 – 12 000 сом/день',
    hint: 'Такси по городу, кафе среднего ценника',
    midKgs: 8500,
  },
  {
    id: 'comfort',
    title: 'Комфорт',
    range: '12 000 – 25 000 сом/день',
    hint: 'Комфортнее жильё, разнообразнее еда и активности',
    midKgs: 18500,
  },
  {
    id: 'premium',
    title: 'Премиум',
    range: 'от 25 000 сом/день',
    hint: 'Индивидуальные туры, лучшие отели и гиды',
    midKgs: 35000,
  },
]

const COMPANIONS = [
  { id: 'solo', label: 'Один(а)', sub: 'соло', icon: '🧳' },
  { id: 'couple', label: 'Пара', sub: 'вдвоём', icon: '💑' },
  { id: 'family', label: 'Семья с детьми', sub: 'с детьми', icon: '👨‍👩‍👧' },
  { id: 'friends', label: 'Компания друзей', sub: 'друзья', icon: '🎉' },
  { id: 'corporate', label: 'Группа / корпоратив', sub: 'организованный выезд', icon: '🚌' },
]

const DURATION_TABS = [
  { id: 'd23', label: '2–3 дня', span: 2 },
  { id: 'd47', label: '4–7 дней', span: 5 },
  { id: 'd814', label: '8–14 дней', span: 10 },
  { id: 'd15', label: '15+ дней', span: 16 },
]

const INTERESTS = [
  { id: 'nature_mountains', label: 'Горы и пики', group: 'Природа', icon: '🏔️' },
  { id: 'nature_lakes', label: 'Озёра', group: 'Природа', icon: '🌊' },
  { id: 'nature_forest', label: 'Леса и ущелья', group: 'Природа', icon: '🌲' },
  { id: 'nature_waterfalls', label: 'Водопады', group: 'Природа', icon: '💧' },
  { id: 'nature_hot', label: 'Горячие источники', group: 'Природа', icon: '♨️' },
  { id: 'culture_yurt', label: 'Юрты и кочевья', group: 'Культура', icon: '⛺' },
  { id: 'culture_history', label: 'История и музеи', group: 'Культура', icon: '🏛️' },
  { id: 'culture_traditions', label: 'Традиции и ремёсла', group: 'Культура', icon: '🎨' },
  { id: 'city_bishkek_osh', label: 'Города и базары', group: 'Город', icon: '🏙️' },
  { id: 'city_night', label: 'Вечерние прогулки', group: 'Город', icon: '🌃' },
  { id: 'food_meat', label: 'Мясная кухня', group: 'Гастрономия', icon: '🍖' },
  { id: 'food_veg', label: 'Вегетарианское', group: 'Гастрономия', icon: '🥗' },
  { id: 'food_chaikhana', label: 'Чайханы и домашняя еда', group: 'Гастрономия', icon: '🫖' },
  { id: 'active_horse', label: 'Конные прогулки', group: 'Актив', icon: '🐎' },
  { id: 'active_jeep', label: 'Джип-туры', group: 'Актив', icon: '🚙' },
  { id: 'active_ski', label: 'Зимний спорт', group: 'Актив', icon: '⛷️' },
]

const DIETARY = [
  { id: 'halal', label: 'Халяль' },
  { id: 'vegetarian', label: 'Вегетарианское' },
  { id: 'vegan', label: 'Веганское' },
  { id: 'glutenfree', label: 'Без глютена' },
  { id: 'lactosefree', label: 'Без лактозы' },
]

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

  const tripLengthDays =
    startDate && endDate && endDate >= startDate ? daysInclusive(startDate, endDate) : 0

  const cityFilter = city.trim().toLowerCase()
  const regionSuggestions = useMemo(() => {
    const base = [...REGION_OPTIONS, SUGGEST_DESTINATION]
    if (!cityFilter) return base
    return base.filter((r) => r.toLowerCase().includes(cityFilter))
  }, [cityFilter])

  function pickRegion(value) {
    setCity(value)
    setCityOpen(false)
  }

  function applyDurationTab(tabId) {
    setDurationTab(tabId)
    const tab = DURATION_TABS.find((t) => t.id === tabId) || DURATION_TABS[1]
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

    const b = BUDGET_PER_DAY.find((x) => x.id === budgetId) || BUDGET_PER_DAY[1]
    const comp = COMPANIONS.find((x) => x.id === companionId) || COMPANIONS[0]
    const labels = INTERESTS.filter((i) => interests.has(i.id)).map((i) => i.label)
    const dietaryLabels = DIETARY.filter((d) => diet.has(d.id)).map((d) => d.label)
    if (dietOther.trim()) dietaryLabels.push(`Другое: ${dietOther.trim()}`)
    const dietarySummary =
      dietaryLabels.length > 0 ? dietaryLabels.join(', ') : 'без особых ограничений'

    const roughTotal = String(Math.min(999999, Math.round(b.midKgs * tripLengthDays)))

    onSubmit({
      city: c,
      dates: formatRuDateRange(startDate, endDate),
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
        labels.length > 0
          ? labels.join(', ')
          : 'общие впечатления по Кыргызстану — подберите маршрут по сезону и интересам',
    })
  }

  const canSubmit =
    city.trim().length > 0 && Boolean(startDate && endDate && endDate >= startDate && tripLengthDays >= 1)

  const groupedInterests = useMemo(() => {
    const g = {}
    for (const i of INTERESTS) {
      if (!g[i.group]) g[i.group] = []
      g[i.group].push(i)
    }
    return g
  }, [])

  return (
    <div className="grid gap-8 lg:grid-cols-5 lg:gap-10 lg:items-start">
      <form
        id="planner-form"
        onSubmit={handleSubmit}
        className="rounded-3xl border border-white/10 bg-slate-900/75 p-5 shadow-2xl shadow-black/40 ring-1 ring-white/[0.06] backdrop-blur-md sm:p-8 lg:col-span-3"
      >
        <h2 className="text-xl font-bold text-white sm:text-2xl">Расскажи о поездке</h2>
        <p className="mt-2 text-sm text-slate-400">
          Чем точнее анкета, тем уместнее маршрут и подсказки по сомам. Всё займёт пару минут.
        </p>

        <div className="mt-8 space-y-10">
          {/* 1 Куда */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Куда едем?</h3>
            <p className="text-sm text-slate-400">Выбери город или регион Кыргызстана</p>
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
                placeholder="Начни вводить или выбери из списка…"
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
              Не знаешь куда? Выбери «{SUGGEST_DESTINATION}» — подберём по сезону и интересам.
            </p>
          </section>

          {/* 2 Когда */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Когда путешествуем?</h3>
            <p className="text-sm text-slate-400">Укажи даты поездки или воспользуйся быстрыми сезонами</p>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'summer', label: 'Этим летом' },
                { id: 'autumn', label: 'Золотая осень' },
                { id: 'winter', label: 'Зимние каникулы' },
                { id: 'spring', label: 'Весенние праздники' },
              ].map((s) => (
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
            <p className="text-xs leading-relaxed text-slate-500">
              Летом чаще тянет на Иссык-Куль и горные перевалы; зимой — на горнолыжку и горячие источники. Точные
              идеи — в ответе ИИ с учётом твоих дат.
            </p>
          </section>

          {/* 3 Сколько дней — табы */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Сколько дней в пути?</h3>
            <p className="text-xs text-slate-500">
              Для первого знакомства с Кыргызстаном часто хватает <strong className="text-slate-400">5–7 дней</strong>
              — совпадает с диапазоном ниже.
            </p>
            <div className="flex flex-wrap gap-2">
              {DURATION_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyDurationTab(t.id)}
                  className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    durationTab === t.id
                      ? 'border-emerald-500/70 bg-emerald-950/40 text-white ring-2 ring-violet-500/25'
                      : 'border-slate-600 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {startDate && endDate ? (
              <p className="text-sm text-emerald-300/90">
                Сейчас в календаре: <strong>{tripLengthDays}</strong>{' '}
                {tripLengthDays === 1 ? 'день' : tripLengthDays < 5 ? 'дня' : 'дней'}
              </p>
            ) : null}
          </section>

          {/* 4 Бюджет */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Какой бюджет на человека в день?</h3>
            <p className="text-sm text-slate-400">Укажи в кыргызских сомах (KGS), ориентир на еду и активности</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {BUDGET_PER_DAY.map((b) => (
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

          {/* 5 С кем */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">С кем путешествуем?</h3>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              {COMPANIONS.map((c) => (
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

          {/* 6 Интересы */}
          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Что хочешь увидеть и попробовать?</h3>
              <p className="mt-1 text-sm text-slate-400">
                Выбери всё, что откликается — чем богаче ввод, тем разнообразнее маршрут
              </p>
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

          {/* 7 Питание */}
          <section className="space-y-3">
            <h3 className="text-lg font-semibold text-white">Особые пожелания по питанию?</h3>
            <div className="flex flex-wrap gap-2">
              {DIETARY.map((d) => (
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
              <label className="mb-1.5 block text-xs font-medium text-slate-500">Другое (свой вариант)</label>
              <input
                type="text"
                value={dietOther}
                onChange={(e) => setDietOther(e.target.value)}
                placeholder="Например, без острого, детское меню…"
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
            {submitting ? 'Подбираем лучшие места…' : 'Сгенерировать мой маршрут'}
          </button>
          {submitting ? (
            <p className="mt-3 text-center text-sm text-slate-400">
              Считаем расстояния, проверяем сезонность и тянем свежие сниппеты из сети…
            </p>
          ) : (
            <p className="mt-2 text-center text-xs text-slate-600">
              После отправки откроется экран с маршрутом, картой и чатом с ИИ.
            </p>
          )}
        </div>
      </form>

      <aside className="space-y-4 lg:col-span-2">
        <p className="text-sm font-medium text-slate-400">Коллаж регионов</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {COLLAGE.map((c) => (
            <figure
              key={c.title}
              className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/50 shadow-lg"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-800">
                <img src={c.src} alt="" className="h-full w-full object-cover" loading="lazy" />
              </div>
              <figcaption className="px-3 py-2.5">
                <p className="font-semibold text-white">{c.title}</p>
                <p className="text-xs text-slate-400">{c.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </aside>
    </div>
  )
}
