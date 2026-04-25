import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { useCatalogTours } from '../../context/CatalogToursContext.jsx'
import MessageBubble from '../MessageBubble.jsx'
import {
  DURATION_OPTIONS,
  INTEREST_KEYS,
  VACATION_TYPE_KEYS,
  matchToursProgressive,
} from '../../utils/tourMatch.js'
import TourCard from './TourCard.jsx'

/**
 * @typedef {'intro' | 'destination' | 'departure' | 'people' | 'vacation' | 'dates' | 'budgetLevel' | 'budgetDetails' | 'duration' | 'interests' | 'results'} MatchStep
 */

const STEPS_LADDER = [
  'intro',
  'destination',
  'departure',
  'people',
  'vacation',
  'dates',
  'budgetLevel',
  'budgetDetails',
  'duration',
  'interests',
  'results',
]

/**
 * @param {object} props
 * @param {boolean} [props.compact]
 */
export default function TourMatchForm({ compact = false }) {
  const { t } = useI18n()
  const m = t.tourMatchForm
  const c = m.chat
  const { allTours } = useCatalogTours()
  const scrollRef = useRef(null)
  const idPrefix = useId()
  const msgId = useRef(0)

  const [step, setStep] = useState(/** @type {MatchStep} */ ('intro'))
  const [messages, setMessages] = useState(/** @type {Array<{ id: string, role: 'user' | 'assistant', content: string }>} */ ([]))
  const [budgetLevel, setBudgetLevel] = useState('')
  const [budgetAmount, setBudgetAmount] = useState('')
  const [budgetScope, setBudgetScope] = useState('per_person')
  const [durationDays, setDurationDays] = useState('')
  const [durationExact, setDurationExact] = useState('')
  const [interests, setInterests] = useState(/** @type {string[]} */ [])
  const [destination, setDestination] = useState('')
  const [departureFrom, setDepartureFrom] = useState('')
  const [peopleCount, setPeopleCount] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [vacationType, setVacationType] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [formError, setFormError] = useState('')

  const newMsgId = useCallback(() => {
    msgId.current += 1
    return `${idPrefix}-m${msgId.current}`
  }, [idPrefix])

  const introOnce = useRef(false)
  useEffect(() => {
    if (introOnce.current) return
    introOnce.current = true
    setMessages([{ id: newMsgId(), role: 'assistant', content: c.intro }])
  }, [c.intro, newMsgId])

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

  const appendMessages = useCallback(
    (pairs) => {
      setMessages((prev) => {
        const next = [...prev]
        for (const p of pairs) {
          if (p.role && p.content) {
            next.push({ id: newMsgId(), role: p.role, content: p.content })
          }
        }
        return next
      })
    },
    [newMsgId]
  )

  const scrollToEnd = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    requestAnimationFrame(() => {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    })
  }, [])

  useEffect(() => {
    scrollToEnd()
  }, [messages, step, formError, scrollToEnd])

  const goNext = useCallback(
    (nextStep) => {
      const i = STEPS_LADDER.indexOf(nextStep)
      if (i < 0) return
      setStep(/** @type {MatchStep} */ (STEPS_LADDER[i]))
    },
    [setStep]
  )

  function qualityLabel(qual) {
    return m.matchQuality[qual] || m.matchQuality.partial
  }

  function handleReset() {
    setSubmitted(false)
    setFormError('')
    setStep('intro')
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
    setMessages([{ id: newMsgId(), role: 'assistant', content: c.intro }])
  }

  function startFlow() {
    appendMessages([
      { role: 'user', content: c.userStarted },
      { role: 'assistant', content: c.askDestination },
    ])
    setStep('destination')
  }

  function confirmDestination() {
    if (!destination.trim()) {
      setFormError(m.destinationRequired)
      return
    }
    setFormError('')
    const line = `${c.summaryKuda} ${destination.trim()}`
    appendMessages([
      { role: 'user', content: line },
      { role: 'assistant', content: c.askDeparture },
    ])
    goNext('departure')
  }

  function confirmDeparture(skip) {
    if (skip) {
      appendMessages([
        { role: 'user', content: c.userSkipped },
        { role: 'assistant', content: c.askPeople },
      ])
      goNext('people')
      return
    }
    const line = departureFrom.trim() ? `${c.summaryOtkuda} ${departureFrom.trim()}` : c.userSkipped
    appendMessages([{ role: 'user', content: line }])
    appendMessages([{ role: 'assistant', content: c.askPeople }])
    goNext('people')
  }

  function confirmPeople(skip) {
    if (skip) {
      appendMessages([{ role: 'user', content: c.userSkipped }])
    } else {
      const n = peopleCount.trim()
      appendMessages([{ role: 'user', content: n ? `${c.summaryPeople} ${n}` : c.userSkipped }])
    }
    appendMessages([{ role: 'assistant', content: c.askVacation }])
    goNext('vacation')
  }

  function confirmVacation() {
    const line = vacationType
      ? `${c.summaryVacation} ${m.vacationTypes[vacationType] ?? vacationType}`
      : `${c.summaryVacation} ${c.summaryAny}`
    appendMessages([
      { role: 'user', content: line },
      { role: 'assistant', content: c.askDates },
    ])
    goNext('dates')
  }

  function confirmDates(skip) {
    if (skip) {
      appendMessages([{ role: 'user', content: c.summaryNoDates }])
    } else {
      const a = dateFrom && dateTo ? `${dateFrom} — ${dateTo}` : dateFrom || dateTo
      appendMessages([{ role: 'user', content: a ? `${c.summaryDates} ${a}` : c.summaryNoDates }])
    }
    appendMessages([{ role: 'assistant', content: c.askBudgetLevel }])
    goNext('budgetLevel')
  }

  function labelBudgetLevel() {
    if (!budgetLevel) return c.summaryAny
    const k = { economy: m.budgetEconomy, standard: m.budgetStandard, comfort: m.budgetComfort, premium: m.budgetPremium }[budgetLevel]
    return k || budgetLevel
  }

  function confirmBudgetLevel() {
    appendMessages([
      { role: 'user', content: `${c.summaryBudgetTier} ${labelBudgetLevel()}` },
      { role: 'assistant', content: c.askBudgetDetails },
    ])
    goNext('budgetDetails')
  }

  function confirmBudgetDetails(skip) {
    if (skip) {
      appendMessages([{ role: 'user', content: c.userSkipped }])
    } else {
      const amount = String(budgetAmount).trim()
      if (amount) {
        const sc = budgetScope === 'per_group' ? m.budgetPerGroup : m.budgetPerPerson
        appendMessages([
          {
            role: 'user',
            content: `${c.summaryBudgetKgs} ${amount} ${c.summaryBudgetKgsFor} ${sc}.`,
          },
        ])
      } else {
        appendMessages([{ role: 'user', content: c.userSkipped }])
      }
    }
    appendMessages([{ role: 'assistant', content: c.askDuration }])
    goNext('duration')
  }

  function confirmDuration() {
    const dOpt = DURATION_OPTIONS.find((o) => o.id === durationDays)
    const dLabel = dOpt ? m.duration[dOpt.labelKey] : c.summaryAny
    const ex = String(durationExact).trim()
    let userLine = `${c.summaryDuration} ${dLabel}`
    if (ex) userLine += `. ${c.summaryExactDays} ${ex}.`
    appendMessages([{ role: 'user', content: userLine }])
    appendMessages([{ role: 'assistant', content: c.askInterests }])
    goNext('interests')
  }

  function toggleInterest(key) {
    setInterests((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  function confirmInterests() {
    let line
    if (!interests.length) {
      line = c.summaryInterestsEmpty
    } else {
      const names = interests.map((k) => m.interests[k] || k).join(', ')
      line = `${c.summaryInterests} ${names}`
    }
    appendMessages([{ role: 'user', content: line }])
    appendMessages([{ role: 'assistant', content: c.seal }])
    setSubmitted(true)
    setStep('results')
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

  const shellCl = compact
    ? 'overflow-hidden rounded-2xl border border-white/10 bg-wa-card/50'
    : 'wa-form-block overflow-hidden !p-0 sm:!p-0'
  const scrollMax = compact ? 'min-h-[220px] max-h-[40vh]' : 'min-h-[min(45vh,420px)] max-h-[min(60vh,520px)]'
  const titleId = `${idPrefix}-title`

  return (
    <div>
      <div className={shellCl} aria-labelledby={titleId}>
        <div
          className="wa-chat-header border-b border-white/10 bg-gradient-to-r from-indigo-950/50 via-slate-900/60 to-teal-950/30 px-4 py-3 sm:px-5 sm:py-4"
        >
          <p id={titleId} className="font-display text-sm font-semibold text-white sm:text-base">
            {c.headTitle}
          </p>
          <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">{c.headSubtitle}</p>
        </div>

        <div
          ref={scrollRef}
          className={`wa-match-scroll wa-chat-scrollbar space-y-3 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5 ${scrollMax}`}
          role="log"
          aria-relevant="additions"
          aria-live="polite"
        >
          {messages.map((msg) => (
            <MessageBubble key={msg.id} role={msg.role} content={msg.content} />
          ))}
        </div>

        <div
          className="wa-input-bar space-y-4 border-t border-white/10 bg-slate-950/50 px-3 py-4 sm:px-5 sm:py-5"
        >
          {step === 'intro' ? (
            <button type="button" onClick={startFlow} className="wa-btn-primary w-full min-h-[52px] sm:w-auto">
              {c.startCta}
            </button>
          ) : null}

          {step === 'results' ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={handleReset} className="wa-btn-secondary w-full min-h-[48px] sm:min-w-[12rem]">
                {c.newSearch}
              </button>
            </div>
          ) : null}

          {step === 'destination' ? (
            <div className="space-y-3">
              <div>
                <label className="wa-label" htmlFor="wa-ai-dest">
                  {m.destinationLabel}
                </label>
                <input
                  id="wa-ai-dest"
                  type="text"
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value)
                    setFormError('')
                  }}
                  placeholder={m.destinationPh}
                  className="wa-input"
                  autoComplete="off"
                  aria-invalid={Boolean(formError)}
                  aria-describedby={formError ? 'wa-ai-dest-err' : undefined}
                />
                {formError ? (
                  <p id="wa-ai-dest-err" className="wa-error-in wa-field-error" role="alert">
                    {formError}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={confirmDestination} className="wa-btn-primary min-h-[50px] w-full sm:w-auto">
                  {c.next}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'departure' ? (
            <div className="space-y-3">
              <div>
                <label className="wa-label" htmlFor="wa-ai-dep">
                  {m.departureLabel}
                </label>
                <input
                  id="wa-ai-dep"
                  type="text"
                  value={departureFrom}
                  onChange={(e) => setDepartureFrom(e.target.value)}
                  placeholder={m.departurePh}
                  className="wa-input"
                  autoComplete="off"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
                <button
                  type="button"
                  onClick={() => confirmDeparture(false)}
                  className="wa-btn-primary min-h-[50px] w-full sm:w-auto"
                >
                  {c.next}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDepartureFrom('')
                    confirmDeparture(true)
                  }}
                  className="wa-btn-ghost min-h-[50px] w-full sm:w-auto"
                >
                  {c.skip}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'people' ? (
            <div className="space-y-3">
              <div>
                <label className="wa-label" htmlFor="wa-ai-people">
                  {m.peopleLabel}
                </label>
                <input
                  id="wa-ai-people"
                  type="number"
                  min={1}
                  value={peopleCount}
                  onChange={(e) => setPeopleCount(e.target.value)}
                  placeholder={m.peoplePh}
                  className="wa-input"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
                <button
                  type="button"
                  onClick={() => confirmPeople(false)}
                  className="wa-btn-primary min-h-[50px] w-full sm:w-auto"
                >
                  {c.next}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPeopleCount('')
                    confirmPeople(true)
                  }}
                  className="wa-btn-ghost min-h-[50px] w-full sm:w-auto"
                >
                  {c.skip}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'vacation' ? (
            <div className="space-y-3">
              <div>
                <label className="wa-label" htmlFor="wa-ai-vac">
                  {m.vacationTypeLabel}
                </label>
                <select
                  id="wa-ai-vac"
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
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={confirmVacation} className="wa-btn-primary min-h-[50px] w-full sm:w-auto">
                  {c.next}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'dates' ? (
            <div className="space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="wa-label" htmlFor="wa-ai-df">
                    {m.dateFromLabel}
                  </label>
                  <input
                    id="wa-ai-df"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="wa-input"
                  />
                </div>
                <div>
                  <label className="wa-label" htmlFor="wa-ai-dt">
                    {m.dateToLabel}
                  </label>
                  <input
                    id="wa-ai-dt"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="wa-input"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
                <button
                  type="button"
                  onClick={() => confirmDates(false)}
                  className="wa-btn-primary min-h-[50px] w-full sm:w-auto"
                >
                  {c.next}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom('')
                    setDateTo('')
                    confirmDates(true)
                  }}
                  className="wa-btn-ghost min-h-[50px] w-full sm:w-auto"
                >
                  {c.skip}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'budgetLevel' ? (
            <div className="space-y-3">
              <div>
                <label className="wa-label" htmlFor="wa-ai-bl">
                  {m.budgetLabel}
                </label>
                <select
                  id="wa-ai-bl"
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
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={confirmBudgetLevel} className="wa-btn-primary min-h-[50px] w-full sm:w-auto">
                  {c.next}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'budgetDetails' ? (
            <div className="space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="wa-label" htmlFor="wa-ai-ba">
                    {m.budgetAmountLabel}
                  </label>
                  <input
                    id="wa-ai-ba"
                    type="number"
                    min={0}
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                    placeholder={m.budgetAmountPh}
                    className="wa-input"
                  />
                </div>
                <div>
                  <label className="wa-label" htmlFor="wa-ai-bs">
                    {m.budgetScopeLabel}
                  </label>
                  <select
                    id="wa-ai-bs"
                    value={budgetScope}
                    onChange={(e) => setBudgetScope(e.target.value)}
                    className="wa-input"
                  >
                    <option value="per_person">{m.budgetPerPerson}</option>
                    <option value="per_group">{m.budgetPerGroup}</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
                <button
                  type="button"
                  onClick={() => confirmBudgetDetails(false)}
                  className="wa-btn-primary min-h-[50px] w-full sm:w-auto"
                >
                  {c.next}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBudgetAmount('')
                    confirmBudgetDetails(true)
                  }}
                  className="wa-btn-ghost min-h-[50px] w-full sm:w-auto"
                >
                  {c.skip}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'duration' ? (
            <div className="space-y-3">
              <div>
                <label className="wa-label" htmlFor="wa-ai-dur">
                  {m.durationLabel}
                </label>
                <select
                  id="wa-ai-dur"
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
                <label className="wa-label" htmlFor="wa-ai-dur-ex">
                  {m.durationExactLabel}
                </label>
                <input
                  id="wa-ai-dur-ex"
                  type="number"
                  min={1}
                  value={durationExact}
                  onChange={(e) => setDurationExact(e.target.value)}
                  placeholder={m.durationExactPh}
                  className="wa-input"
                />
                <p className="mt-1.5 text-xs text-slate-500">{m.durationExactHint}</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={confirmDuration} className="wa-btn-primary min-h-[50px] w-full sm:w-auto">
                  {c.next}
                </button>
              </div>
            </div>
          ) : null}

          {step === 'interests' ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-400">{m.interestsLabel}</p>
                <div className="mt-3 flex flex-wrap gap-2">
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
              </div>
              <button type="button" onClick={confirmInterests} className="wa-btn-primary min-h-[50px] w-full sm:w-auto">
                {c.findTours}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {submitted && bundle && step === 'results' ? (
        <div className="mt-8 wa-page-enter">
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
