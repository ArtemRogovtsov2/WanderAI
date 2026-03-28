import { useMemo, useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { useCatalogTours } from '../../context/CatalogToursContext.jsx'
import {
  DURATION_OPTIONS,
  INTEREST_KEYS,
  VACATION_TYPE_KEYS,
  matchToursProgressive,
} from '../../utils/tourMatch.js'
import TourCard from './TourCard.jsx'

export default function TourMatchForm({ compact = false }) {
  const { t } = useI18n()
  const m = t.tourMatchForm
  const { allTours } = useCatalogTours()
  const [budgetLevel, setBudgetLevel] = useState('')
  const [budgetAmount, setBudgetAmount] = useState('')
  const [budgetScope, setBudgetScope] = useState('per_person')
  const [durationDays, setDurationDays] = useState('')
  const [durationExact, setDurationExact] = useState('')
  const [interests, setInterests] = useState([])
  const [destination, setDestination] = useState('')
  const [departureFrom, setDepartureFrom] = useState('')
  const [peopleCount, setPeopleCount] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [vacationType, setVacationType] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')

  const params = useMemo(
    () => ({
      budgetLevel,
      budgetAmount,
      budgetScope,
      durationDays,
      durationExact,
      interests: interests.length ? interests : null,
      destination,
      departureFrom,
      peopleCount,
      dateFrom,
      dateTo,
      vacationType,
    }),
    [
      budgetLevel,
      budgetAmount,
      budgetScope,
      durationDays,
      durationExact,
      interests,
      destination,
      departureFrom,
      peopleCount,
      dateFrom,
      dateTo,
      vacationType,
    ]
  )

  const bundle = useMemo(() => {
    if (!submitted) return null
    return matchToursProgressive(params, allTours)
  }, [submitted, params, allTours])

  function toggleInterest(key) {
    setInterests((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!destination.trim()) {
      setFormError(m.destinationRequired)
      return
    }
    setFormError('')
    setSubmitted(true)
  }

  function handleReset() {
    setSubmitted(false)
    setFormError('')
    setBudgetLevel('')
    setBudgetAmount('')
    setBudgetScope('per_person')
    setDurationDays('')
    setDurationExact('')
    setInterests([])
    setDestination('')
    setDepartureFrom('')
    setPeopleCount('')
    setDateFrom('')
    setDateTo('')
    setVacationType('')
  }

  function qualityLabel(q) {
    return m.matchQuality[q] || m.matchQuality.partial
  }

  function renderSection(title, hint, entries) {
    if (!entries?.length) return null
    return (
      <div className="mt-10">
        <h4 className="font-display text-base font-semibold text-white">{title}</h4>
        {hint ? <p className="mt-2 text-sm text-slate-500">{hint}</p> : null}
        <div className="mt-6 grid auto-rows-fr gap-6 sm:grid-cols-2">
          {entries.map((entry) => (
            <TourCard
              key={entry.tour.id}
              tour={entry.tour}
              matchMeta={{ quality: entry.quality, label: qualityLabel(entry.quality) }}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={compact ? '' : 'wa-form-block'}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <fieldset className="space-y-4 border-0 p-0">
          <legend className="wa-h2 mb-1 text-base sm:text-lg">{m.blockRoute}</legend>
          <p className="text-xs text-slate-500">{m.blockRouteHint}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="wa-label" htmlFor="wa-match-dest">
                {m.destinationLabel}
              </label>
              <input
                id="wa-match-dest"
                type="text"
                value={destination}
                onChange={(e) => {
                  setDestination(e.target.value)
                  setFormError('')
                }}
                placeholder={m.destinationPh}
                className="wa-input"
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? 'wa-match-form-err' : undefined}
              />
            </div>
            <div>
              <label className="wa-label" htmlFor="wa-match-dep">
                {m.departureLabel}
              </label>
              <input
                id="wa-match-dep"
                type="text"
                value={departureFrom}
                onChange={(e) => setDepartureFrom(e.target.value)}
                placeholder={m.departurePh}
                className="wa-input"
              />
            </div>
          </div>
        </fieldset>
        {formError ? (
          <p id="wa-match-form-err" className="wa-field-error" role="alert">
            {formError}
          </p>
        ) : null}

        <fieldset className="space-y-4 border-0 p-0">
          <legend className="font-display text-base font-semibold text-white">{m.blockTrip}</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="wa-label" htmlFor="wa-match-people">
                {m.peopleLabel}
              </label>
              <input
                id="wa-match-people"
                type="number"
                min={1}
                value={peopleCount}
                onChange={(e) => setPeopleCount(e.target.value)}
                placeholder={m.peoplePh}
                className="wa-input"
              />
            </div>
            <div>
              <label className="wa-label" htmlFor="wa-match-vacation">
                {m.vacationTypeLabel}
              </label>
              <select
                id="wa-match-vacation"
                value={vacationType}
                onChange={(e) => setVacationType(e.target.value)}
                className="wa-input"
              >
              <option value="">{m.vacationAny}</option>
              {VACATION_TYPE_KEYS.map((key) => (
                <option key={key} value={key}>
                  {m.vacationTypes[key]}
                </option>
              ))}
            </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="wa-label" htmlFor="wa-match-df">
                {m.dateFromLabel}
              </label>
              <input
                id="wa-match-df"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="wa-input"
              />
            </div>
            <div>
              <label className="wa-label" htmlFor="wa-match-dt">
                {m.dateToLabel}
              </label>
              <input
                id="wa-match-dt"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="wa-input"
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-0 p-0">
          <legend className="font-display text-base font-semibold text-white">{m.blockBudget}</legend>
          <div>
            <label className="wa-label" htmlFor="wa-match-budget-lvl">
              {m.budgetLabel}
            </label>
            <select
              id="wa-match-budget-lvl"
              value={budgetLevel}
              onChange={(e) => setBudgetLevel(e.target.value)}
              className="wa-input"
            >
            <option value="">{m.budgetAny}</option>
            <option value="economy">{m.budgetEconomy}</option>
            <option value="standard">{m.budgetStandard}</option>
            <option value="comfort">{m.budgetComfort}</option>
            <option value="premium">{m.budgetPremium}</option>
          </select>
        </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="wa-label" htmlFor="wa-match-budget-amt">
                {m.budgetAmountLabel}
              </label>
              <input
                id="wa-match-budget-amt"
                type="number"
                min={0}
                value={budgetAmount}
                onChange={(e) => setBudgetAmount(e.target.value)}
                placeholder={m.budgetAmountPh}
                className="wa-input"
              />
            </div>
            <div>
              <label className="wa-label" htmlFor="wa-match-budget-scope">
                {m.budgetScopeLabel}
              </label>
              <select
                id="wa-match-budget-scope"
                value={budgetScope}
                onChange={(e) => setBudgetScope(e.target.value)}
                className="wa-input"
              >
              <option value="per_person">{m.budgetPerPerson}</option>
              <option value="per_group">{m.budgetPerGroup}</option>
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-0 p-0">
          <legend className="font-display text-base font-semibold text-white">{m.blockDuration}</legend>
          <div>
            <label className="wa-label" htmlFor="wa-match-duration">
              {m.durationLabel}
            </label>
            <select
              id="wa-match-duration"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className="wa-input"
            >
            {DURATION_OPTIONS.map((o) => (
              <option key={o.id || 'any'} value={o.id}>
                {m.duration[o.labelKey]}
              </option>
            ))}
            </select>
          </div>
          <div>
            <label className="wa-label" htmlFor="wa-match-duration-exact">
              {m.durationExactLabel}
            </label>
            <input
              id="wa-match-duration-exact"
              type="number"
              min={1}
              value={durationExact}
              onChange={(e) => setDurationExact(e.target.value)}
              placeholder={m.durationExactPh}
              className="wa-input"
            />
            <p className="mt-1.5 text-xs text-slate-500">{m.durationExactHint}</p>
          </div>
        </fieldset>

        <fieldset className="space-y-3 border-0 p-0">
          <legend className="font-display text-base font-semibold text-white">{m.interestsLabel}</legend>
          <div className="flex flex-wrap gap-2">
            {INTEREST_KEYS.map((key) => (
              <label
                key={key}
                className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  interests.includes(key)
                    ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-100'
                    : 'border-slate-600 text-slate-400 hover:border-slate-500'
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={interests.includes(key)}
                  onChange={() => toggleInterest(key)}
                />
                {m.interests[key]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
          <button type="submit" className="wa-btn-primary min-h-[52px] w-full sm:w-auto">
            {m.submit}
          </button>
          {submitted ? (
            <button type="button" onClick={handleReset} className="wa-btn-secondary min-h-[48px] w-full sm:w-auto">
              {m.reset}
            </button>
          ) : null}
        </div>
      </form>

      {submitted && bundle ? (
        <div className="mt-10">
          <h3 className="font-display text-lg font-semibold text-white">{m.resultsTitle}</h3>
          <p className="mt-2 text-sm text-slate-500">{m.resultsHint}</p>

          {bundle.showNoPerfectHint ? (
            <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-950/25 px-4 py-3 text-sm text-amber-100/90">
              {m.noPerfectMatch}
            </div>
          ) : (
            <p className="mt-6 rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-4 py-3 text-sm text-emerald-100/85">
              {m.strictSuccessHint}
            </p>
          )}

          {renderSection(m.sectionStrict, m.strictSectionHint, bundle.strict)}
          {renderSection(m.sectionRelaxed, m.relaxedSectionHint, bundle.relaxed)}
          {renderSection(m.sectionFallback, m.fallbackSectionHint, bundle.fallback)}

          {bundle.strict.length === 0 && bundle.relaxed.length === 0 && bundle.fallback.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">{m.noResults}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
