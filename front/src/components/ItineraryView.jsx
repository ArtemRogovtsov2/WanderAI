import { useState, useEffect, useRef, useMemo } from 'react'
import { isTrustedItineraryImageUrl } from '../utils/itineraryImage.js'
import { resolveCommonsThumbnail } from '../utils/commonsImage.js'
import { useI18n } from '../context/I18nContext.jsx'
import { interpolate } from '../i18n/dictionaries.js'

function normalizeHighlights(h) {
  if (Array.isArray(h)) {
    return h.map((x) => String(x).trim()).filter(Boolean)
  }
  if (typeof h === 'string' && h.trim()) return [h.trim()]
  return []
}

function trustedImageKey(u) {
  return typeof u === 'string' && isTrustedItineraryImageUrl(u) ? u.slice(0, 96) : 'n'
}

function ItemHero({ mapQuery, city, imageUrl, title, variant = 'hero' }) {
  const trusted =
    typeof imageUrl === 'string' && imageUrl.trim() && isTrustedItineraryImageUrl(imageUrl)
  const isThumb = variant === 'thumb'

  const [phase, setPhase] = useState(() => (trusted ? 'ready' : 'loading'))
  const [src, setSrc] = useState(() => (trusted ? imageUrl : null))
  const wikiFallbackTried = useRef(false)

  useEffect(() => {
    wikiFallbackTried.current = false
    let cancelled = false
    if (trusted) {
      queueMicrotask(() => {
        if (cancelled) return
        setSrc(imageUrl)
        setPhase('ready')
      })
      return () => {
        cancelled = true
      }
    }
    queueMicrotask(() => {
      if (cancelled) return
      setPhase('loading')
      setSrc(null)
    })
    ;(async () => {
      const url = await resolveCommonsThumbnail({
        mapQuery,
        title,
        city: city || '',
      })
      if (cancelled) return
      if (url) {
        setSrc(url)
        setPhase('ready')
      } else {
        setPhase('fallback')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [trusted, imageUrl, mapQuery, title, city])

  const frame =
    isThumb
      ? 'aspect-[4/3] max-h-28 rounded-xl sm:max-h-none sm:h-28 sm:w-36'
      : 'aspect-[16/10] h-auto w-full'

  if (phase === 'fallback') {
    return (
      <div
        className={`flex w-full items-center justify-center bg-gradient-to-br from-slate-900 via-teal-950/50 to-slate-950 ${frame}`}
        aria-hidden
      >
        <span
          className={`select-none opacity-25 ${isThumb ? 'text-3xl' : 'text-5xl'}`}
          title={title || ''}
        >
          📍
        </span>
      </div>
    )
  }

  if (phase === 'loading') {
    return <div className={`${frame} animate-pulse bg-slate-800/80`} aria-hidden />
  }

  const onImgError = () => {
    if (trusted && !wikiFallbackTried.current && src === imageUrl) {
      wikiFallbackTried.current = true
      setPhase('loading')
      setSrc(null)
      resolveCommonsThumbnail({ mapQuery, title, city: city || '' }).then((url) => {
        if (url) {
          setSrc(url)
          setPhase('ready')
        } else {
          setPhase('fallback')
        }
      })
      return
    }
    setPhase('fallback')
  }

  return (
    <img
      src={src || undefined}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={
        isThumb
          ? 'h-28 w-full rounded-xl object-cover sm:h-28 sm:w-36'
          : 'aspect-[16/10] h-auto w-full object-cover'
      }
      onError={onImgError}
    />
  )
}

export default function ItineraryView({ itinerary, trip, onShowPlaceOnMap }) {
  const { t } = useI18n()
  const iv = t.itinerary

  const catLabel = useMemo(
    () => ({
      sight: iv.sight,
      food: iv.food,
      transport: iv.transport,
      photo: iv.photo,
      rest: iv.rest,
      other: iv.other,
    }),
    [iv.sight, iv.food, iv.transport, iv.photo, iv.rest, iv.other]
  )

  if (!itinerary?.days?.length) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10 text-center">
        <p className="text-sm leading-relaxed text-slate-500">
          {interpolate(iv.empty, { days: String(trip?.days || 3) })}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl space-y-10 px-3 py-2 pb-4 sm:max-w-2xl sm:space-y-12 sm:px-4">
      {itinerary.days.map((day, di) => (
        <section key={day.day ?? di} className="wa-itinerary-day space-y-5 sm:space-y-6">
          <header className="border-b border-slate-800/90 pb-3 sm:pb-4">
            <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl sm:text-[1.65rem]">
              {interpolate(iv.day, { n: String(day.day) })}
            </h2>
            {day.title ? (
              <p className="mt-1 text-sm font-medium leading-snug text-teal-400/95 sm:text-base">
                {String(day.title)}
              </p>
            ) : null}
          </header>

          <div className="flex flex-col gap-6 sm:gap-8">
            {(day.items || []).map((raw, idx) => {
              const it = raw && typeof raw === 'object' ? raw : {}
              const mq = String(it.mapQuery || it.title || '').trim()
              const catKey = String(it.category || '')
                .trim()
                .toLowerCase()
              const cat = catLabel[catKey] || catLabel.other
              const highlights = normalizeHighlights(it.highlights)
              const duration = it.duration != null ? String(it.duration).trim() : ''
              const summary = it.summary != null ? String(it.summary).trim() : ''

              return (
                <article
                  key={idx}
                  className="rounded-2xl border border-slate-800/80 bg-zinc-950/60 px-3 py-3 shadow-md shadow-black/20 sm:border-slate-800/90 sm:bg-zinc-950/80 sm:px-4 sm:py-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                    <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 sm:text-xs">
                        {it.time ? (
                          <span className="inline-flex items-center gap-1 font-mono text-cyan-400/90">
                            <span aria-hidden>🕐</span>
                            {String(it.time)}
                          </span>
                        ) : null}
                        {duration ? (
                          <span className="rounded-full bg-slate-800/90 px-2 py-0.5 text-slate-400">
                            {duration}
                          </span>
                        ) : null}
                        <span className="rounded-full border border-slate-700/80 px-2 py-0.5 text-slate-500">
                          {cat}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold leading-snug text-slate-50 sm:text-lg">
                        {it.title || iv.pointFallback}
                      </h3>

                      {summary ? (
                        <p className="text-[14px] leading-relaxed text-slate-400 sm:text-[15px]">{summary}</p>
                      ) : null}

                      {highlights.length > 0 ? (
                        <div className="border-t border-slate-800/80 pt-2.5 sm:pt-3">
                          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 sm:text-xs">
                            {iv.tips}
                          </p>
                          <ul className="list-inside list-disc space-y-1 text-[13px] leading-relaxed text-slate-400 marker:text-teal-600 sm:space-y-1.5 sm:text-sm">
                            {highlights.map((line, li) => (
                              <li key={li} className="[overflow-wrap:anywhere] pl-0.5">
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : null}

                      {mq && typeof onShowPlaceOnMap === 'function' ? (
                        <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-800/80 pt-3">
                          <button
                            type="button"
                            onClick={() => onShowPlaceOnMap(mq)}
                            className="min-h-[44px] touch-manipulation text-left text-xs font-medium text-teal-400/95 underline decoration-teal-600/50 underline-offset-4 hover:text-teal-300 sm:min-h-0 sm:text-sm"
                          >
                            {iv.onMap}
                          </button>
                        </div>
                      ) : null}
                    </div>

                    <div className="shrink-0 sm:w-36">
                      <ItemHero
                        key={`${di}-${idx}-${mq}-${trustedImageKey(it.imageUrl)}`}
                        variant="thumb"
                        mapQuery={mq}
                        city={trip?.city || ''}
                        imageUrl={it.imageUrl}
                        title={String(it.title || '')}
                      />
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
