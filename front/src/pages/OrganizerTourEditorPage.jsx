import { useCallback, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { ORGANIZER_TOUR_JSON_SYSTEM, buildUserPromptForTourGeneration } from '../ai/generateTourFromPrompt.ts'
import {
  ORGANIZER_ROAD_ROUTE_JSON_SYSTEM,
  buildUserPromptForRoadRoute,
} from '../ai/generateOrganizerRoadRoute.ts'
import { postChatMessages } from '../services/assistantChatService'
import { humanizeChatError } from '../utils/humanizeError.js'
import { extractJsonObject } from '../utils/extractJsonFromAssistant.ts'
import { normalizeTourRoadRoute } from '../utils/normalizeTourRoadRoute.ts'
import {
  buildOrganizerRoadRouteContext,
  enrichTourRoadRouteWithGeometry,
  mergeSuggestRouteBreaksIfSparse,
} from '../utils/buildOrganizerRoadRouteContext.ts'
import TourRoadRouteSection from '../components/tours/TourRoadRouteSection.jsx'
import RoadRouteEditorMap from '../components/organizers/RoadRouteEditorMap.jsx'
import heroHomeWebp from '@assets/hero-home.webp'
import { SEED_ORGANIZERS } from '../data/toursSeed.js'
import { hasStackingDuplicateAmong } from '../utils/tourCatalogRules'
import { digitsOnly } from '../utils/numericInput'
import { hasContactLeak } from '../utils/platformContactHints'

function slugifyTitle(title) {
  return String(title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
}

function parseItineraryText(text) {
  const lines = String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  if (!lines.length) return [{ day: 1, title: 'День 1', description: '' }]
  return lines.map((line, i) => {
    const m = line.match(/^день\s*(\d+)[:：]\s*(.+)$/i)
    const day = m ? Number(m[1]) : i + 1
    const rest = m ? m[2] : line.replace(/^день\s*\d+[:：]\s*/i, '')
    const parts = rest.split(/\s*[—–\-|]\s*/)
    const title = (parts[0] || `День ${day}`).trim()
    const description = parts.slice(1).join(' — ').trim()
    return { day, title, description }
  })
}

function itineraryToText(days) {
  return (days || [])
    .map((d) => `День ${d.day}: ${d.title} — ${d.description}`)
    .join('\n')
}

function parseList(s) {
  return String(s || '')
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean)
}

function collectTourTextForLeakCheck(form) {
  return [
    form.shortDescription,
    form.startDatesNote,
    form.nutritionNote,
    form.tags,
    form.itineraryText,
    form.includedServices,
    form.regions,
  ]
    .map((s) => String(s || ''))
    .join('\n')
}

function aiJsonToForm(obj) {
  const it = Array.isArray(obj.itinerary)
    ? obj.itinerary.map((x, i) => ({
        day: Number(x.day) || i + 1,
        title: String(x.title || `День ${i + 1}`),
        description: String(x.description || ''),
      }))
    : []
  return {
    title: String(obj.title || ''),
    shortDescription: String(obj.shortDescription || ''),
    itineraryText: itineraryToText(it),
    priceFrom: digitsOnly(obj.priceFrom != null ? obj.priceFrom : ''),
    priceModel: obj.priceModel === 'per_group' ? 'per_group' : 'per_person',
    durationDays: String(obj.durationDays != null ? obj.durationDays : ''),
    nutrition: String(obj.nutrition || 'included_breakfast'),
    nutritionNote: String(obj.nutritionNote || ''),
    includedServices: Array.isArray(obj.includedServices) ? obj.includedServices.join(', ') : '',
    regions: Array.isArray(obj.regions) ? obj.regions.join(', ') : '',
    departureFrom: String(obj.departureFrom || ''),
    groupSizeMin: String(obj.groupSizeMin != null ? obj.groupSizeMin : ''),
    groupSizeMax: String(obj.groupSizeMax != null ? obj.groupSizeMax : ''),
    startDates: Array.isArray(obj.startDates) ? obj.startDates.join(', ') : '',
    startDatesNote: String(obj.startDatesNote || ''),
    tags: Array.isArray(obj.tags) ? obj.tags.join(', ') : '',
    isHot: Boolean(obj.isHot),
    coverImage: '',
    gallery: '',
  }
}

const emptyForm = () => ({
  title: '',
  shortDescription: '',
  itineraryText: '',
  priceFrom: '',
  priceModel: 'per_person',
  durationDays: '',
  nutrition: 'included_breakfast',
  nutritionNote: '',
  includedServices: '',
  regions: '',
  departureFrom: 'Бишкек',
  groupSizeMin: '',
  groupSizeMax: '',
  startDates: '',
  startDatesNote: '',
  tags: '',
  isHot: false,
  coverImage: '',
  gallery: '',
})

export default function OrganizerTourEditorPage() {
  const { t } = useI18n()
  const e = t.organizerTourEditor
  const { isLoggedIn, user } = useAuth()
  const hasAiRouteAccess = user?.role === 'organizer' && user?.organizerAiRoutePaid === true
  const { publishTour, myPublishedTours } = useCatalogTours()
  const navigate = useNavigate()
  const [platformOrganizerId, setPlatformOrganizerId] = useState(SEED_ORGANIZERS[0]?.id ?? '')
  const [form, setForm] = useState(emptyForm)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState(null)
  const [saveError, setSaveError] = useState(null)

  const [routeFrom, setRouteFrom] = useState('Бишкек')
  const [routeTo, setRouteTo] = useState('')
  const [routeDepartureTime, setRouteDepartureTime] = useState('08:00')
  const [routeGroupType, setRouteGroupType] = useState('family')
  const [routeStopFreq, setRouteStopFreq] = useState('moderate')
  /** @type {import('../types/tourTypes').TourRoadRoute | null} */
  const [roadRoute, setRoadRoute] = useState(null)
  /** @type {Array<[number, number]> | null} */
  const [roadRoutePolyline, setRoadRoutePolyline] = useState(null)
  const [routeAiLoading, setRouteAiLoading] = useState(false)
  const [routeAiError, setRouteAiError] = useState(null)

  const defaultCover = useMemo(() => heroHomeWebp, [])

  const update = useCallback((patch) => {
    setForm((f) => ({ ...f, ...patch }))
  }, [])

  const handleAiGenerate = useCallback(async () => {
    const trimmed = aiPrompt.trim()
    if (!trimmed || aiLoading) return
    setAiLoading(true)
    setAiError(null)
    try {
      const content = await postChatMessages([
        { role: 'system', content: ORGANIZER_TOUR_JSON_SYSTEM },
        { role: 'user', content: buildUserPromptForTourGeneration(trimmed) },
      ])
      const json = extractJsonObject(content)
      if (!json) {
        setAiError(e.aiParseError)
        return
      }
      setForm((f) => ({ ...f, ...aiJsonToForm(json) }))
    } catch (err) {
      setAiError(humanizeChatError(err instanceof Error ? err.message : String(err)))
    } finally {
      setAiLoading(false)
    }
  }, [aiPrompt, aiLoading, e.aiParseError])

  const roadRouteLabels = useMemo(
    () => ({
      sectionTitle: e.roadPreviewTitle,
      totalTravel: e.roadTotalTravel,
      minutes: e.roadMinutes,
      arrival: e.roadArrival,
      departure: e.roadDepartureLabel,
      legFromPrev: e.roadLegFromPrev,
      roadDay: e.roadDay,
      roadOvernight: e.roadOvernight,
      type_food: e.roadTypeFood,
      type_toilet: e.roadTypeToilet,
      type_photo: e.roadTypePhoto,
      type_rest: e.roadTypeRest,
      type_waypoint: e.roadTypeWaypoint,
      type_fuel: e.roadTypeFuel,
      type_lodging: e.roadTypeLodging,
    }),
    [e]
  )

  const handleRouteAiGenerate = useCallback(async () => {
    if (!hasAiRouteAccess || routeAiLoading) return
    const from = routeFrom.trim()
    const to = routeTo.trim()
    if (!from || !to) {
      setRouteAiError(e.roadErrPlaces)
      return
    }
    const durationDays = Math.max(1, Math.floor(Number(form.durationDays) || 1))
    setRouteAiLoading(true)
    setRouteAiError(null)
    setRoadRoutePolyline(null)
    try {
      const ctx = await buildOrganizerRoadRouteContext(from, to, durationDays)
      if (!ctx) {
        setRouteAiError(e.roadErrRoute)
        return
      }
      const content = await postChatMessages([
        { role: 'system', content: ORGANIZER_ROAD_ROUTE_JSON_SYSTEM },
        {
          role: 'user',
          content: buildUserPromptForRoadRoute({
            fromPlace: from,
            toPlace: to,
            departureTime: routeDepartureTime.trim() || '08:00',
            groupType: routeGroupType,
            stopFrequency: routeStopFreq,
            durationDays,
            routeContextText: ctx.statsForPrompt,
          }),
        },
      ])
      const json = extractJsonObject(content)
      const normalized = normalizeTourRoadRoute(json)
      if (!normalized) {
        setRouteAiError(e.roadParseError)
        return
      }
      const enriched = await enrichTourRoadRouteWithGeometry(normalized, ctx.polyline)
      const merged = mergeSuggestRouteBreaksIfSparse(enriched, ctx.polyline)
      setRoadRoute(merged)
      setRoadRoutePolyline(ctx.polyline)
    } catch (err) {
      setRouteAiError(humanizeChatError(err instanceof Error ? err.message : String(err)))
    } finally {
      setRouteAiLoading(false)
    }
  }, [
    hasAiRouteAccess,
    routeAiLoading,
    routeFrom,
    routeTo,
    routeDepartureTime,
    routeGroupType,
    routeStopFreq,
    form.durationDays,
    e.roadErrPlaces,
    e.roadParseError,
    e.roadErrRoute,
  ])

  const handleSave = useCallback(
    (ev) => {
      ev.preventDefault()
      setSaveError(null)
      const title = form.title.trim()
      const priceFrom = Number(form.priceFrom)
      const durationDays = Number(form.durationDays)
      if (!title) {
        setSaveError(e.errTitle)
        return
      }
      if (!Number.isFinite(priceFrom) || priceFrom < 0) {
        setSaveError(e.errPrice)
        return
      }
      if (!Number.isFinite(durationDays) || durationDays < 1) {
        setSaveError(e.errDuration)
        return
      }
      if (!platformOrganizerId) {
        setSaveError(e.errOrganizer)
        return
      }
      if (hasContactLeak(collectTourTextForLeakCheck(form))) {
        setSaveError(e.errContactLeak)
        return
      }
      const slug = `${slugifyTitle(title) || 'tour'}-${Date.now()}`
      const cover = form.coverImage.trim() || defaultCover
      const galleryUrls = parseList(form.gallery)
      const itinerary = parseItineraryText(form.itineraryText)
      const nowIso = new Date().toISOString()
      const gMin = form.groupSizeMin.trim() ? Number(form.groupSizeMin) : undefined
      const gMax = form.groupSizeMax.trim() ? Number(form.groupSizeMax) : undefined

      /** @type {import('../types/tourTypes').TourItem} */
      const tour = {
        id: `pub-${Date.now()}`,
        slug,
        title,
        shortDescription: form.shortDescription.trim() || title,
        itinerary,
        priceFrom,
        priceModel: form.priceModel === 'per_group' ? 'per_group' : 'per_person',
        groupSizeMax: Number.isFinite(gMax) ? gMax : undefined,
        groupSizeMin: Number.isFinite(gMin) ? gMin : undefined,
        durationDays,
        nutrition: form.nutrition,
        nutritionNote: form.nutritionNote.trim() || undefined,
        includedServices: parseList(form.includedServices),
        coverImage: cover,
        gallery: galleryUrls.length ? galleryUrls : [cover],
        organizerId: platformOrganizerId,
        organizerOwnerEmail: user.email,
        departureFrom: form.departureFrom.trim() || undefined,
        startDates: parseList(form.startDates).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)),
        startDatesNote: form.startDatesNote.trim() || undefined,
        tags: parseList(form.tags),
        isHot: form.isHot,
        regions: parseList(form.regions).length ? parseList(form.regions) : ['Кыргызстан'],
        createdAt: nowIso,
        updatedAt: nowIso,
      }
      if (roadRoute && roadRoute.stops?.length) {
        tour.roadRoute = roadRoute
      }
      if (user?.email && hasStackingDuplicateAmong(tour, myPublishedTours, user.email)) {
        setSaveError(e.errDuplicateTour)
        return
      }
      publishTour(tour)
      navigate(`/tours/${slug}`)
    },
    [
      form,
      user,
      publishTour,
      navigate,
      defaultCover,
      platformOrganizerId,
      roadRoute,
      e.errTitle,
      e.errPrice,
      e.errDuration,
      e.errOrganizer,
      e.errDuplicateTour,
      e.errContactLeak,
      myPublishedTours,
    ]
  )

  if (!isLoggedIn || user?.role !== 'organizer') {
    return <Navigate to="/organizers" replace />
  }

  return (
    <>
      <DocumentTitle title={e.docTitle} description={e.docDescription} />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/90">{e.badge}</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">{e.heading}</h1>
        <p className="mt-2 text-sm text-slate-400">{e.lead}</p>
        <Link to="/organizer" className="mt-4 inline-block text-sm text-emerald-400 hover:underline">
          ← {e.backDashboard}
        </Link>

        <div className="mt-8 rounded-2xl border border-violet-500/25 bg-violet-950/20 p-6">
          <h2 className="font-display text-base font-semibold text-white">{e.aiBlockTitle}</h2>
          <p className="mt-1 text-xs text-slate-500">{e.aiBlockLead}</p>
          <label className="mb-2 mt-4 block text-xs font-medium text-slate-400">{e.aiPromptLabel}</label>
          <textarea
            value={aiPrompt}
            onChange={(ev) => setAiPrompt(ev.target.value)}
            rows={4}
            placeholder={e.aiPromptPlaceholder}
            className="min-h-[120px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500/50"
          />
          <p className="mt-2 text-xs text-slate-500">{e.aiHint}</p>
          {aiError ? <p className="mt-3 text-sm text-amber-200/90">{aiError}</p> : null}
          <button
            type="button"
            disabled={aiLoading || !aiPrompt.trim()}
            onClick={handleAiGenerate}
            className="mt-4 min-h-[48px] rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 px-6 text-sm font-semibold text-white disabled:opacity-50"
          >
            {aiLoading ? e.aiLoading : e.aiGenerate}
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-10 space-y-5 rounded-2xl border border-white/10 bg-slate-950/40 p-6 sm:p-8">
          <h2 className="font-display text-lg font-semibold text-white">{e.formSection}</h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fPlatformOrganizer}</label>
            <select
              value={platformOrganizerId}
              onChange={(ev) => setPlatformOrganizerId(ev.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            >
              {SEED_ORGANIZERS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.companyName} · {o.ratingAverage?.toFixed(1) ?? '—'}/5
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">{e.fPlatformOrganizerHint}</p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fTitle}</label>
            <input
              type="text"
              value={form.title}
              onChange={(ev) => update({ title: ev.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fDesc}</label>
            <textarea
              value={form.shortDescription}
              onChange={(ev) => update({ shortDescription: ev.target.value })}
              rows={3}
              className="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{e.fPrice}</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={form.priceFrom}
                onChange={(ev) => update({ priceFrom: digitsOnly(ev.target.value) })}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{e.fPriceModel}</label>
              <select
                value={form.priceModel}
                onChange={(ev) => update({ priceModel: ev.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
              >
                <option value="per_person">{e.optPerPerson}</option>
                <option value="per_group">{e.optPerGroup}</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{e.fDuration}</label>
              <input
                type="number"
                min={1}
                value={form.durationDays}
                onChange={(ev) => update({ durationDays: ev.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{e.fDeparture}</label>
              <input
                type="text"
                value={form.departureFrom}
                onChange={(ev) => update({ departureFrom: ev.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fRegions}</label>
            <input
              type="text"
              value={form.regions}
              onChange={(ev) => update({ regions: ev.target.value })}
              placeholder={e.phRegions}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{e.fGroupMin}</label>
              <input
                type="number"
                min={1}
                value={form.groupSizeMin}
                onChange={(ev) => update({ groupSizeMin: ev.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{e.fGroupMax}</label>
              <input
                type="number"
                min={1}
                value={form.groupSizeMax}
                onChange={(ev) => update({ groupSizeMax: ev.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fDates}</label>
            <input
              type="text"
              value={form.startDates}
              onChange={(ev) => update({ startDates: ev.target.value })}
              placeholder={e.phDates}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fDatesNote}</label>
            <input
              type="text"
              value={form.startDatesNote}
              onChange={(ev) => update({ startDatesNote: ev.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fNutrition}</label>
            <select
              value={form.nutrition}
              onChange={(ev) => update({ nutrition: ev.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            >
              <option value="included_full">{e.nutFull}</option>
              <option value="included_breakfast">{e.nutBreakfast}</option>
              <option value="partial">{e.nutPartial}</option>
              <option value="not_included">{e.nutNone}</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fNutritionNote}</label>
            <input
              type="text"
              value={form.nutritionNote}
              onChange={(ev) => update({ nutritionNote: ev.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fIncluded}</label>
            <textarea
              value={form.includedServices}
              onChange={(ev) => update({ includedServices: ev.target.value })}
              rows={2}
              placeholder={e.phIncluded}
              className="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fItinerary}</label>
            <textarea
              value={form.itineraryText}
              onChange={(ev) => update({ itineraryText: ev.target.value })}
              rows={6}
              placeholder={e.phItinerary}
              className="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>

          <div className="rounded-2xl border border-teal-500/20 bg-teal-950/15 p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-white">{e.roadBlockTitle}</h3>
            <p className="mt-1 text-xs text-slate-500">{e.roadBlockLead}</p>
            {!hasAiRouteAccess ? (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
                <p className="text-sm text-amber-100/90">{e.roadPaywall}</p>
                <Link
                  to="/organizer#organizer-ai-route"
                  className="mt-3 inline-flex min-h-12 items-center justify-center rounded-xl bg-gradient-to-r from-teal-600 to-violet-600 px-5 text-sm font-semibold text-white"
                >
                  {e.roadPaywallCta}
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">{e.roadFrom}</label>
                    <input
                      type="text"
                      value={routeFrom}
                      onChange={(ev) => setRouteFrom(ev.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-teal-500/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">{e.roadTo}</label>
                    <input
                      type="text"
                      value={routeTo}
                      onChange={(ev) => setRouteTo(ev.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-teal-500/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">{e.roadDeparture}</label>
                    <input
                      type="time"
                      value={routeDepartureTime}
                      onChange={(ev) => setRouteDepartureTime(ev.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-teal-500/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">{e.fDuration}</label>
                    <input
                      type="number"
                      min={1}
                      value={form.durationDays}
                      onChange={(ev) => update({ durationDays: ev.target.value })}
                      className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-teal-500/50"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-400">{e.roadGroupType}</label>
                    <select
                      value={routeGroupType}
                      onChange={(ev) => setRouteGroupType(ev.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-teal-500/50"
                    >
                      <option value="family">{e.roadGroupFamily}</option>
                      <option value="active">{e.roadGroupActive}</option>
                      <option value="seniors">{e.roadGroupSeniors}</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-slate-400">{e.roadStopFreq}</label>
                    <select
                      value={routeStopFreq}
                      onChange={(ev) => setRouteStopFreq(ev.target.value)}
                      className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-teal-500/50"
                    >
                      <option value="rare">{e.roadFreqRare}</option>
                      <option value="moderate">{e.roadFreqModerate}</option>
                      <option value="often">{e.roadFreqOften}</option>
                    </select>
                  </div>
                </div>
                {routeAiError ? <p className="mt-3 text-sm text-amber-200/90">{routeAiError}</p> : null}
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    disabled={routeAiLoading || !routeFrom.trim() || !routeTo.trim()}
                    onClick={handleRouteAiGenerate}
                    className="min-h-[52px] flex-1 rounded-xl bg-gradient-to-r from-teal-600 to-violet-600 px-6 text-sm font-semibold text-white disabled:opacity-50 sm:min-w-[14rem] sm:flex-none"
                  >
                    {routeAiLoading ? e.roadGenerating : e.roadGenerate}
                  </button>
                  {roadRoute?.stops?.length ? (
                    <button
                      type="button"
                      onClick={() => {
                        setRoadRoute(null)
                        setRoadRoutePolyline(null)
                      }}
                      className="min-h-[48px] rounded-xl border border-white/20 px-5 text-sm font-medium text-slate-300 hover:bg-white/5"
                    >
                      {e.roadClear}
                    </button>
                  ) : null}
                </div>
                {roadRoute?.stops?.length && roadRoutePolyline && roadRoutePolyline.length > 1 ? (
                  <div className="mt-6">
                    <p className="mb-2 text-xs font-medium text-slate-500">{e.roadMapTitle}</p>
                    <RoadRouteEditorMap
                      polyline={roadRoutePolyline}
                      stops={roadRoute.stops}
                      labels={roadRouteLabels}
                      mapPointLabel={e.roadMapPoint}
                    />
                    <p className="mt-2 text-xs text-slate-500">{e.roadMapOpenPopup}</p>
                    <p className="mt-1 text-xs text-slate-600">{e.roadMapNote}</p>
                  </div>
                ) : null}
                {roadRoute?.stops?.length ? (
                  <div className="mt-6 rounded-xl border border-white/10 bg-slate-950/40 p-4">
                    <TourRoadRouteSection route={roadRoute} labels={roadRouteLabels} />
                  </div>
                ) : null}
              </>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fTags}</label>
            <input
              type="text"
              value={form.tags}
              onChange={(ev) => update({ tags: ev.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fCover}</label>
            <input
              type="url"
              value={form.coverImage}
              onChange={(ev) => update({ coverImage: ev.target.value })}
              placeholder={e.phCover}
              className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-900 px-3 text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">{e.fGallery}</label>
            <textarea
              value={form.gallery}
              onChange={(ev) => update({ gallery: ev.target.value })}
              rows={2}
              placeholder={e.phGallery}
              className="w-full rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-500/50"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={form.isHot}
              onChange={(ev) => update({ isHot: ev.target.checked })}
              className="rounded border-slate-600"
            />
            {e.fHot}
          </label>
          {saveError ? <p className="text-sm text-amber-200/90">{saveError}</p> : null}
          <button
            type="submit"
            className="min-h-[52px] w-full rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 text-sm font-semibold text-white sm:w-auto sm:px-10"
          >
            {e.savePublish}
          </button>
          <p className="text-xs text-slate-500">{e.saveNote}</p>
        </form>
      </div>
    </>
  )
}
