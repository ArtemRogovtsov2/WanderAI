import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getCityMapView } from '../utils/kgCityCoords.js'
import { geocodeQuery } from '../utils/geocodeClient.js'
import { fetchDrivingRouteLatLngs } from '../utils/routeClient.js'
import { suggestRouteBreaks } from '../utils/mapRouteBreaks.js'

const CATEGORY_POPUP = {
  food: 'Еда',
  rest: 'Пауза / туалет',
  photo: 'Фото / вид',
  sight: 'Осмотр',
  transport: 'Транспорт',
  other: '',
}

function normMapKey(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function findMarkerForQuery(markerMap, focusQuery) {
  const nq = normMapKey(focusQuery)
  if (!nq || !markerMap?.size) return null
  if (markerMap.has(nq)) return markerMap.get(nq)
  for (const [k, marker] of markerMap) {
    if (k.includes(nq) || nq.includes(k)) return marker
  }
  return null
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Строка для Nominatim: явный mapQuery или название + город (как у карточек «Маршрут»). */
function geocodeQueryForItem(it, city) {
  const mq = String(it?.mapQuery || '').trim()
  if (mq) return mq
  const title = String(it?.title || '').trim()
  if (!title) return ''
  const c = String(city || '').trim()
  if (c) return `${title}, ${c}, Кыргызстан`
  return `${title}, Kyrgyzstan`
}

function nearSameLatLng(a, b) {
  if (!a || !b) return false
  return Math.abs(a[0] - b[0]) < 0.0002 && Math.abs(a[1] - b[1]) < 0.0002
}

/** Точка отправления: «откуда», иначе город поездки как опорный узел маршрута. */
function departureGeocodeQuery(origin, city) {
  const o = String(origin || '').trim()
  if (o) return `${o}, Кыргызстан`
  const c = String(city || '').trim()
  if (c) return `${c}, Кыргызстан`
  return ''
}

export default function PlanMap({
  city,
  origin,
  departureLabel = 'Старт',
  itinerary,
  focusQuery,
  onFocusHandled,
  active,
  emptyItineraryHint,
  mapRouteLoading = 'Маршрут загружается, пожалуйста, подождите…',
  mapBreakToilet = 'Туалет / санитарная остановка',
  mapBreakCafe = 'Кафе / место для еды',
  mapBreakBoth = 'Кафе и санитарная пауза',
  mapBreakPopupNote = '',
  mapFooterLegend = '',
}) {
  const hostRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const markersByKeyRef = useRef(new Map())
  const focusQueryRef = useRef(null)
  const onFocusHandledRef = useRef(onFocusHandled)
  const [note, setNote] = useState('')
  const [mapOverlayLoading, setMapOverlayLoading] = useState(false)

  useEffect(() => {
    onFocusHandledRef.current = onFocusHandled
  }, [onFocusHandled])

  useEffect(() => {
    focusQueryRef.current = focusQuery ? String(focusQuery).trim() : ''
  }, [focusQuery])

  useEffect(() => {
    if (!hostRef.current || mapRef.current) return
    const view = getCityMapView(city)
    const map = L.map(hostRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView([view.lat, view.lon], view.zoom)

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CARTO',
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map)

    const layer = L.layerGroup().addTo(map)
    layerRef.current = layer
    mapRef.current = map

    const onResize = () => map.invalidateSize()
    window.addEventListener('resize', onResize)
    requestAnimationFrame(() => map.invalidateSize())

    return () => {
      window.removeEventListener('resize', onResize)
      map.remove()
      mapRef.current = null
      layerRef.current = null
    }
  }, [city])

  useEffect(() => {
    if (!active) return
    const map = mapRef.current
    if (!map) return
    const id = requestAnimationFrame(() => map.invalidateSize())
    return () => cancelAnimationFrame(id)
  }, [active])

  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!map || !layer) return

    layer.clearLayers()
    markersByKeyRef.current = new Map()
    setNote('')

    const items = []
    if (itinerary?.days) {
      for (const d of itinerary.days) {
        for (const it of d.items || []) {
          if (geocodeQueryForItem(it, city)) items.push(it)
        }
      }
    }

    const depQ = departureGeocodeQuery(origin, city)
    const hasRoutePoints = items.length > 0 || depQ

    if (!hasRoutePoints) {
      setMapOverlayLoading(false)
      setNote(
        emptyItineraryHint ||
          'Добавьте маршрут в ответе ИИ — маркеры появятся после геокодинга.'
      )
      if (focusQueryRef.current) onFocusHandledRef.current?.()
      return
    }

    setMapOverlayLoading(true)
    let cancelled = false
    ;(async () => {
      try {
      /** @type {Array<{ lat: number; lon: number; label: string; query: string; kind: 'start' | 'stop'; seq?: number; category?: string }>} */
      const resolved = []

      if (depQ) {
        if (cancelled) return
        const g0 = await geocodeQuery(depQ)
        if (!cancelled && g0) {
          resolved.push({
            lat: g0.lat,
            lon: g0.lon,
            label: departureLabel,
            query: depQ,
            kind: 'start',
          })
        }
      }

      const maxStops = Math.min(items.length, 24)
      for (let i = 0; i < maxStops; i++) {
        if (cancelled) return
        const it = items[i]
        const q = geocodeQueryForItem(it, city)
        if (!q) continue
        const g = await geocodeQuery(q)
        if (cancelled || !g) continue
        const ll = [g.lat, g.lon]
        const prev = resolved.length ? [resolved[resolved.length - 1].lat, resolved[resolved.length - 1].lon] : null
        if (prev && nearSameLatLng(prev, ll)) continue
        const catRaw = typeof it.category === 'string' ? it.category.trim().toLowerCase() : ''
        const cat =
          catRaw && Object.prototype.hasOwnProperty.call(CATEGORY_POPUP, catRaw) ? catRaw : ''
        resolved.push({
          lat: g.lat,
          lon: g.lon,
          label: String(it.title || q).trim(),
          query: q,
          kind: 'stop',
          seq: resolved.filter((r) => r.kind === 'stop').length + 1,
          category: cat || undefined,
        })
      }

      if (cancelled) return

      if (resolved.length === 0) {
        setNote('Не удалось найти координаты — попробуйте уточнить названия в чате.')
        if (focusQueryRef.current) onFocusHandledRef.current?.()
        return
      }

      if (cancelled) return

      const latlngs = resolved.map((r) => [r.lat, r.lon])

      let routeNote = ''
      /** @type {[number, number][] | null} */
      let pathForBreaks = null

      if (latlngs.length >= 2) {
        const road = await fetchDrivingRouteLatLngs(
          resolved.map((r) => ({ lat: r.lat, lon: r.lon }))
        )
        if (cancelled) return
        if (road && road.length >= 2) {
          L.polyline(road, {
            color: '#14b8a6',
            weight: 4,
            opacity: 0.88,
          }).addTo(layer)
          routeNote = ''
          pathForBreaks = road
        } else {
          L.polyline(latlngs, {
            color: '#14b8a6',
            weight: 3,
            opacity: 0.55,
            dashArray: '10 8',
          }).addTo(layer)
          routeNote = ' Линия по прямой — маршрут по дорогам сейчас недоступен.'
          pathForBreaks = latlngs
        }
      }

      if (cancelled) return

      const breaksSuggestions =
        pathForBreaks && pathForBreaks.length >= 2 ? suggestRouteBreaks(pathForBreaks) : []

      for (const br of breaksSuggestions) {
        if (cancelled) return
        const isBoth = br.kind === 'both'
        const title = isBoth ? mapBreakBoth : mapBreakToilet
        const cafeLine =
          isBoth
            ? `<br/><span style="color:#cbd5e1;font-size:11px">${esc(mapBreakCafe)}</span>`
            : ''
        const noteLine = mapBreakPopupNote
          ? `<br/><span style="color:#64748b;font-size:11px;line-height:1.3">${esc(mapBreakPopupNote)}</span>`
          : ''
        const iconHtml = isBoth
          ? `<div class="wa-route-break wa-route-break-both" title="">☕</div>`
          : `<div class="wa-route-break wa-route-break-toilet" title="">🚻</div>`
        L.marker([br.lat, br.lon], {
          zIndexOffset: -280,
          icon: L.divIcon({
            className: 'wa-route-marker-wrap',
            html: iconHtml,
            iconSize: [22, 22],
            iconAnchor: [11, 11],
          }),
        })
          .addTo(layer)
          .bindPopup(
            `<div style="font-size:13px;line-height:1.35"><strong>${esc(title)}</strong>${cafeLine}<br/><span style="color:#94a3b8;font-size:12px">~${br.distanceKm} км по маршруту</span>${noteLine}</div>`
          )
      }

      if (cancelled) return

      for (let i = 0; i < resolved.length; i++) {
        const r = resolved[i]
        const isStart = r.kind === 'start'
        const n = isStart ? null : r.seq
        const catKey = r.category || 'other'
        const catLine =
          !isStart && r.category && CATEGORY_POPUP[catKey]
            ? `<br/><span style="color:#94a3b8;font-size:12px">${esc(CATEGORY_POPUP[catKey])}</span>`
            : ''
        const marker = L.marker([r.lat, r.lon], {
          icon: L.divIcon({
            className: 'wa-route-marker-wrap',
            html: isStart
              ? `<div class="wa-route-marker-start" title="${String(departureLabel).replace(/"/g, '&quot;')}">▶</div>`
              : `<div class="wa-route-marker">${n}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        }).addTo(layer)
        marker.bindPopup(
          `<div style="font-size:13px;line-height:1.35">${
            isStart
              ? `<span style="color:#a78bfa;font-weight:600">${esc(departureLabel)}</span>`
              : `<span style="color:#5eead4;font-weight:600">#${n}</span>`
          }<br/><strong>${esc(r.label)}</strong>${catLine}</div>`
        )
        const key = normMapKey(r.query)
        if (key) markersByKeyRef.current.set(key, marker)
        if (!isStart && r.label) {
          const tk = normMapKey(r.label)
          if (tk && tk !== key) markersByKeyRef.current.set(tk, marker)
        }
      }

      if (latlngs.length > 0) {
        const b = L.latLngBounds(latlngs)
        for (const br of breaksSuggestions) b.extend([br.lat, br.lon])
        map.fitBounds(b, { padding: [48, 48], maxZoom: 14 })
        const skipped = items.length - maxStops
        const skipMsg =
          skipped > 0
            ? `Показано ${Math.min(items.length, maxStops)} из ${items.length} остановок (лимит Nominatim).`
            : ''
        setNote([skipMsg, routeNote].filter(Boolean).join(''))
      }

      if (cancelled) return

      const fq = focusQueryRef.current
      if (fq) {
        const marker = findMarkerForQuery(markersByKeyRef.current, fq)
        if (marker) {
          const ll = marker.getLatLng()
          map.setView(ll, Math.max(map.getZoom(), 15), { animate: true })
          marker.openPopup()
        }
        onFocusHandledRef.current?.()
      }
      } finally {
        if (!cancelled) setMapOverlayLoading(false)
      }
    })()

    return () => {
      cancelled = true
      setMapOverlayLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mapBreak* / mapFooterLegend: только текст; геокодинг — по itinerary/city
  }, [itinerary, city, origin, departureLabel, emptyItineraryHint])

  useEffect(() => {
    const map = mapRef.current
    if (!map || markersByKeyRef.current.size === 0) return
    const fq = focusQuery ? String(focusQuery).trim() : ''
    if (!fq) return
    const marker = findMarkerForQuery(markersByKeyRef.current, fq)
    if (marker) {
      const ll = marker.getLatLng()
      map.setView(ll, Math.max(map.getZoom(), 15), { animate: true })
      marker.openPopup()
    }
    onFocusHandledRef.current?.()
  }, [focusQuery])

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <div ref={hostRef} className="h-full min-h-[240px] w-full rounded-2xl border border-slate-700/80" />
        {mapOverlayLoading ? (
          <div
            className="absolute inset-0 z-[600] flex flex-col items-center justify-center gap-5 rounded-2xl border border-slate-700/80 bg-slate-950/93 backdrop-blur-[2px] motion-reduce:backdrop-blur-none"
            role="status"
            aria-live="polite"
            aria-busy="true"
          >
            <div
              className="h-11 w-11 rounded-full border-2 border-teal-500/25 border-t-teal-400 motion-safe:animate-spin motion-reduce:animate-none"
              aria-hidden
            />
            <p className="max-w-[min(280px,88vw)] px-4 text-center text-sm font-medium leading-snug text-slate-100">
              {mapRouteLoading}
            </p>
            <div className="wa-map-loading-dots flex items-center justify-center" aria-hidden>
              <span />
              <span />
              <span />
            </div>
          </div>
        ) : null}
      </div>
      {note && <p className="mt-2 text-center text-xs text-slate-500">{note}</p>}
      {mapFooterLegend ? (
        <p className="mt-2 text-center text-[11px] leading-snug text-slate-600">{mapFooterLegend}</p>
      ) : null}
    </div>
  )
}
