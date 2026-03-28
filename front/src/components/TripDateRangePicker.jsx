import { useEffect, useId, useRef, useState } from 'react'
import {
  DEFAULT_TRIP_DAYS,
  addDaysIso,
  formatDateRangeForLang,
  parseIsoLocal,
  toIsoFromDate,
} from '../utils/tripDates.js'
import { useI18n } from '../context/I18nContext.jsx'
import { interpolate } from '../i18n/dictionaries.js'

const LOCALE_MAP = { ru: 'ru-RU', ky: 'ky-KG', en: 'en-GB' }

function sameCalendarDay(a, b) {
  if (!a || !b) return false
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function dayInRange(d, from, to) {
  if (!from || !to) return false
  const t = d.getTime()
  return t >= from.getTime() && t <= to.getTime()
}

function buildMonthCells(year, month) {
  const first = new Date(year, month, 1, 12, 0, 0)
  const firstDow = first.getDay()
  const leading = (firstDow + 6) % 7
  const nDays = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < leading; i++) cells.push({ type: 'empty' })
  for (let d = 1; d <= nDays; d++) cells.push({ type: 'day', day: d })
  while (cells.length < 42) cells.push({ type: 'empty' })
  return cells
}

export default function TripDateRangePicker({
  startDate,
  endDate,
  onRangeChange,
  defaultSpanDays = DEFAULT_TRIP_DAYS,
}) {
  const { t, lang } = useI18n()
  const dp = t.datePicker
  const calLocale = LOCALE_MAP[lang] || 'ru-RU'
  const uid = useId()
  const wrapRef = useRef(null)
  const popRef = useRef(null)
  const [open, setOpen] = useState(false)

  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())

  const [draftFrom, setDraftFrom] = useState(null)
  const [draftTo, setDraftTo] = useState(null)

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    function onPointer(e) {
      if (!open) return
      const t = e.target
      if (wrapRef.current?.contains(t) || popRef.current?.contains(t)) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [open])

  const monthLabel = new Intl.DateTimeFormat(calLocale, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(viewYear, viewMonth, 1))
  const monthTitle = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)

  const cells = buildMonthCells(viewYear, viewMonth)

  function openPopover() {
    const s = parseIsoLocal(startDate)
    const e = parseIsoLocal(endDate)
    if (!s) {
      setDraftFrom(null)
      setDraftTo(null)
    } else if (e && endDate >= startDate) {
      setDraftFrom(s)
      setDraftTo(e)
    } else {
      setDraftFrom(s)
      setDraftTo(s)
    }
    if (s) {
      setViewYear(s.getFullYear())
      setViewMonth(s.getMonth())
    }
    setOpen(true)
  }

  function handleDayClick(dayNum) {
    const d = new Date(viewYear, viewMonth, dayNum, 12, 0, 0)

    if (!draftFrom || (draftFrom && draftTo)) {
      setDraftFrom(d)
      setDraftTo(null)
      return
    }

    let a = draftFrom
    let b = d
    if (b < a) [a, b] = [b, a]
    const maxEnd = new Date(a)
    maxEnd.setDate(maxEnd.getDate() + 20)
    if (b > maxEnd) b = maxEnd
    setDraftFrom(a)
    setDraftTo(b)
    onRangeChange(toIsoFromDate(a), toIsoFromDate(b))
    setOpen(false)
  }

  function applyDefaultSpan() {
    if (!draftFrom) return
    const isoEnd = draftTo ? toIsoFromDate(draftTo) : addDaysIso(toIsoFromDate(draftFrom), defaultSpanDays - 1)
    let a = draftFrom
    let b = parseIsoLocal(isoEnd) || draftFrom
    if (b < a) [a, b] = [b, a]
    const maxEnd = new Date(a)
    maxEnd.setDate(maxEnd.getDate() + 20)
    if (b > maxEnd) b = maxEnd
    onRangeChange(toIsoFromDate(a), toIsoFromDate(b))
    setOpen(false)
  }

  function goMonth(delta) {
    const d = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  const displayText =
    startDate && endDate && endDate >= startDate
      ? formatDateRangeForLang(startDate, endDate, lang)
      : ''

  const rangeEndForPaint = draftTo || draftFrom
  const hasSpan = draftFrom && draftTo && !sameCalendarDay(draftFrom, draftTo)

  return (
    <div ref={wrapRef} className="relative">
      <label className="mb-1 block text-xs text-slate-400 sm:text-sm" htmlFor={uid}>
        {dp.title}
      </label>
      <button
        id={uid}
        type="button"
        onClick={() => (open ? setOpen(false) : openPopover())}
        className={`flex min-h-[44px] w-full items-center rounded-xl border bg-slate-950/90 px-3 py-2.5 text-left text-sm outline-none transition hover:border-slate-500 sm:min-h-[48px] sm:px-4 sm:text-base ${
          displayText ? 'border-teal-500/50 text-slate-100' : 'border-slate-600 text-slate-500'
        } ${open ? 'ring-2 ring-teal-500/40' : ''}`}
      >
        {displayText || dp.pick}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/50 sm:bg-black/35" aria-hidden />
          <div
            ref={popRef}
            className="fixed left-3 right-3 z-50 flex max-h-[min(52dvh,400px)] flex-col overflow-y-auto overscroll-contain rounded-xl border border-slate-600/90 bg-slate-950 p-2 shadow-2xl shadow-black/60 max-sm:bottom-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:absolute sm:left-0 sm:right-0 sm:top-full sm:mt-1.5 sm:max-h-none sm:min-w-[272px] sm:overflow-visible sm:p-2.5"
            role="dialog"
            aria-label={dp.calendar}
          >
            <div className="mb-1 flex shrink-0 items-center justify-between gap-1.5 px-0.5">
              <button
                type="button"
                onClick={() => goMonth(-1)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-base text-slate-300 hover:bg-slate-800 sm:h-9 sm:w-9"
                aria-label={dp.prevMonth}
              >
                ‹
              </button>
              <span className="min-w-0 truncate px-1 text-center text-sm font-semibold capitalize text-slate-100 sm:text-base">
                {monthTitle}
              </span>
              <button
                type="button"
                onClick={() => goMonth(1)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-base text-slate-300 hover:bg-slate-800 sm:h-9 sm:w-9"
                aria-label={dp.nextMonth}
              >
                ›
              </button>
            </div>

            <div className="grid shrink-0 grid-cols-7 gap-y-0 text-center text-[9px] font-medium uppercase tracking-tight text-slate-500 sm:text-[10px]">
              {dp.weekdays.map((w) => (
                <div key={w} className="py-0.5">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid min-h-0 shrink grid-cols-7 gap-x-0 gap-y-0 text-center">
              {cells.map((cell, idx) => {
                if (cell.type === 'empty') {
                  return <div key={`e-${idx}`} className="h-7 sm:h-8" />
                }
                const cd = new Date(viewYear, viewMonth, cell.day, 12, 0, 0)
                const inRange =
                  hasSpan &&
                  draftFrom &&
                  rangeEndForPaint &&
                  dayInRange(cd, draftFrom, rangeEndForPaint)
                const isStart = draftFrom && sameCalendarDay(cd, draftFrom)
                const isEnd = draftTo && sameCalendarDay(cd, draftTo)
                const isSingle =
                  isStart && (!draftTo || sameCalendarDay(draftFrom, draftTo))

                return (
                  <button
                    key={`d-${idx}`}
                    type="button"
                    onClick={() => handleDayClick(cell.day)}
                    className={`relative flex h-7 w-full items-center justify-center rounded-full text-[11px] font-medium transition sm:h-8 sm:text-xs ${
                      inRange && !isStart && !isEnd
                        ? 'bg-teal-900/40 text-slate-100'
                        : 'text-slate-200 hover:bg-slate-800/90'
                    } ${isStart || isEnd ? 'z-[1]' : ''}`}
                  >
                    {(isStart || isEnd) && (
                      <span
                        className={`absolute inset-0.5 rounded-full border-2 sm:inset-0 ${
                          isSingle
                            ? 'border-white bg-teal-600'
                            : isStart
                              ? 'border-white bg-teal-700'
                              : 'border-white bg-teal-600'
                        }`}
                      />
                    )}
                    <span className="relative">{cell.day}</span>
                  </button>
                )
              })}
            </div>

            <p className="mt-1.5 shrink-0 border-t border-slate-800 pt-1.5 text-center text-[10px] leading-snug text-slate-500 sm:text-[11px]">
              {interpolate(dp.hint, { n: String(defaultSpanDays) })}
            </p>

            <div className="mt-1.5 flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[40px] flex-1 rounded-lg border border-slate-600 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 sm:rounded-xl sm:py-2 sm:text-sm"
              >
                {dp.close}
              </button>
              <button
                type="button"
                disabled={!draftFrom}
                onClick={applyDefaultSpan}
                className="min-h-[40px] flex-1 rounded-lg bg-teal-600 py-1.5 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-35 sm:rounded-xl sm:py-2 sm:text-sm"
              >
                {dp.done}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
