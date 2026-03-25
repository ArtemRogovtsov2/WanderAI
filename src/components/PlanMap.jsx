import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getCityMapView } from '../utils/kgCityCoords.js'
import { geocodeQuery } from '../utils/geocodeClient.js'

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

export default function PlanMap({ city, itinerary, focusQuery, onFocusHandled, active }) {
  const hostRef = useRef(null)
  const mapRef = useRef(null)
  const layerRef = useRef(null)
  const markersByKeyRef = useRef(new Map())
  const focusQueryRef = useRef(null)
  const onFocusHandledRef = useRef(onFocusHandled)
  const [note, setNote] = useState('')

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
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- сброс статуса перед новым прогоном геокодинга */
    setNote('')

    const items = []
    if (itinerary?.days) {
      for (const d of itinerary.days) {
        for (const it of d.items || []) {
          if (geocodeQueryForItem(it, city)) items.push(it)
        }
      }
    }

    if (items.length === 0) {
      setNote('Добавьте маршрут в ответе ИИ — маркеры появятся после геокодинга.')
      if (focusQueryRef.current) onFocusHandledRef.current?.()
      return
    }

    let cancelled = false
    ;(async () => {
      const max = Math.min(items.length, 24)
      const resolved = []
      for (let i = 0; i < max; i++) {
        if (cancelled) return
        const it = items[i]
        const q = geocodeQueryForItem(it, city)
        if (!q) continue
        const g = await geocodeQuery(q)
        if (cancelled || !g) continue
        resolved.push({ g, it, q })
      }
      if (cancelled) return

      const latlngs = resolved.map((r) => [r.g.lat, r.g.lon])
      if (latlngs.length >= 2) {
        L.polyline(latlngs, {
          color: '#14b8a6',
          weight: 2,
          opacity: 0.45,
          dashArray: '8 10',
        }).addTo(layer)
      }

      for (let i = 0; i < resolved.length; i++) {
        const { g, it, q } = resolved[i]
        const n = i + 1
        const marker = L.marker([g.lat, g.lon], {
          icon: L.divIcon({
            className: 'wa-route-marker-wrap',
            html: `<div class="wa-route-marker">${n}</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        }).addTo(layer)
        marker.bindPopup(
          `<div style="font-size:13px;line-height:1.35"><span style="color:#5eead4;font-weight:600">#${n}</span><br/><strong>${esc(it.title || q)}</strong></div>`
        )
        const key = normMapKey(q)
        if (key) markersByKeyRef.current.set(key, marker)
        const titleKey = normMapKey(it.title || '')
        if (titleKey && titleKey !== key) markersByKeyRef.current.set(titleKey, marker)
        const mqOnly = normMapKey(String(it.mapQuery || '').trim())
        if (mqOnly && mqOnly !== key && mqOnly !== titleKey) markersByKeyRef.current.set(mqOnly, marker)
      }

      if (latlngs.length > 0) {
        map.fitBounds(latlngs, { padding: [48, 48], maxZoom: 14 })
        setNote(
          latlngs.length < items.length
            ? `Показано ${latlngs.length} из ${items.length} точек (лимит и скорость Nominatim).`
            : ''
        )
      } else {
        setNote('Не удалось найти координаты — попробуйте уточнить названия в чате.')
      }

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
    })()

    return () => {
      cancelled = true
    }
  }, [itinerary, city])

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
    <div className="flex h-full min-h-[min(50dvh,420px)] flex-col px-2">
      <div ref={hostRef} className="min-h-[280px] flex-1 rounded-2xl border border-slate-700/80" />
      {note && <p className="mt-2 text-center text-xs text-slate-500">{note}</p>}
      <p className="mt-2 text-center text-[11px] leading-snug text-slate-600">
        Данные OpenStreetMap (тёмная тема CARTO). Точки — по mapQuery или названию места; геокодинг Nominatim.
      </p>
    </div>
  )
}
