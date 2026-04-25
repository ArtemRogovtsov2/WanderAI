import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const KG_SOUTH_WEST = [39.0, 69.2]
const KG_NORTH_EAST = [43.4, 80.4]

/** @param {string | undefined} s */
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** @param {string | undefined} t */
function markerPalette(t) {
  switch (t) {
    case 'food':
      return { stroke: '#f59e0b', fill: '#422006' }
    case 'toilet':
      return { stroke: '#38bdf8', fill: '#0c4a6e' }
    case 'photo':
      return { stroke: '#a78bfa', fill: '#3b0764' }
    case 'rest':
      return { stroke: '#34d399', fill: '#064e3b' }
    case 'fuel':
      return { stroke: '#fb923c', fill: '#7c2d12' }
    case 'lodging':
      return { stroke: '#e879f9', fill: '#4a044e' }
    case 'waypoint':
    default:
      return { stroke: '#94a3b8', fill: '#1e293b' }
  }
}

/**
 * @param {Record<string, string> | undefined} labels
 * @param {string | undefined} t
 */
function typeLabelFromDict(labels, t) {
  if (!t) return labels?.type_waypoint || 'waypoint'
  const key = `type_${t}`
  return (labels && labels[key]) || labels?.type_waypoint || t
}

/**
 * @param {object} stop
 * @param {Record<string, string> | undefined} labels
 * @param {string} [pointFmt] roadMapPoint with {n}
 */
function buildStopPopupHtml(stop, labels, pointFmt) {
  const type = stop.stopType || 'waypoint'
  const tLabel = typeLabelFromDict(labels, type)
  const order = stop.order != null ? String(stop.order) : ''
  const point = (pointFmt || '№{n}').replace('{n}', order)
  const name = esc(stop.name) || (labels && esc(labels.type_waypoint)) || '—'
  const times = []
  if (stop.arrivalTime) times.push(`<div>${esc(labels?.arrival || 'In')}: <strong>${esc(stop.arrivalTime)}</strong></div>`)
  if (stop.departureTime) times.push(`<div>${esc(labels?.departure || 'Out')}: <strong>${esc(stop.departureTime)}</strong></div>`)
  const timeBlock = times.length ? `<div class="t">${times.join('')}</div>` : ''
  const leg =
    stop.legMinutesFromPrevious != null && Number(stop.legMinutesFromPrevious) > 0
      ? `<div class="d">${esc(labels?.legFromPrev || 'Leg')}: ~${esc(String(stop.legMinutesFromPrevious))} ${esc(labels?.minutes || 'min')}</div>`
      : ''
  const commentText = (stop.comment || '').trim()
  const com = commentText ? `<div class="c">${esc(commentText)}</div>` : ''
  const coords =
    stop.lat != null && stop.lng != null
      ? `<div class="g">${esc(stop.lat.toFixed(4))}, ${esc(stop.lng.toFixed(4))}</div>`
      : ''
  return `
  <div class="wr">
    <div class="b">${esc(tLabel)}</div>
    <div class="h">${name}</div>
    ${order ? `<div class="n">${esc(point)}</div>` : ''}
    ${timeBlock}
    ${leg}
    ${com}
    ${coords}
  </div>`
}

/**
 * @param {{
 *   polyline: [number, number][],
 *   stops?: Array<import('../../types/tourTypes').TourRoadStop> | null,
 *   labels?: Record<string, string> | null,
 *   mapPointLabel?: string,
 *   className?: string
 * }} props
 */
export default function RoadRouteEditorMap({ polyline, stops, labels, mapPointLabel, className = '' }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null))
  const mapRef = useRef(/** @type {L.Map | null} */ (null))
  const groupRef = useRef(/** @type {L.LayerGroup | null} */ (null))

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const southWest = L.latLng(KG_SOUTH_WEST[0], KG_SOUTH_WEST[1])
    const northEast = L.latLng(KG_NORTH_EAST[0], KG_NORTH_EAST[1])
    const bounds = L.latLngBounds(southWest, northEast)

    const map = L.map(el, {
      minZoom: 5,
      maxBounds: bounds,
      maxBoundsViscosity: 0.9,
    })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(map)
    const group = L.layerGroup().addTo(map)
    mapRef.current = map
    groupRef.current = group
    return () => {
      map.remove()
      mapRef.current = null
      groupRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const group = groupRef.current
    if (!map || !group) return
    group.clearLayers()

    const line = polyline && Array.isArray(polyline) && polyline.length > 1
      ? polyline.map(([lat, lon]) => [lat, lon])
      : null
    if (line) {
      L.polyline(line, { color: '#2dd4bf', weight: 4, opacity: 0.88 }).addTo(group)
    }

    const toBounds = line ? L.latLngBounds(line) : L.latLngBounds(
      L.latLng(KG_SOUTH_WEST[0], KG_SOUTH_WEST[1]),
      L.latLng(KG_NORTH_EAST[0], KG_NORTH_EAST[1])
    )

    const ls = labels || undefined
    const pFmt = mapPointLabel || '№{n}'

    if (stops && stops.length) {
      for (const s of stops) {
        if (s.lat == null || s.lng == null) continue
        toBounds.extend([s.lat, s.lng])
        const pal = markerPalette(s.stopType)
        const m = L.circleMarker([s.lat, s.lng], {
          radius: 9,
          color: pal.stroke,
          weight: 2,
          fillColor: pal.fill,
          fillOpacity: 0.95,
        })
        const tLabel = typeLabelFromDict(ls, s.stopType)
        const short = [
          tLabel,
          s.name && String(s.name).trim() ? `· ${String(s.name).trim().slice(0, 42)}` : '',
        ]
          .filter(Boolean)
          .join(' ')
        m.bindTooltip(short, { direction: 'top', offset: [0, -6], className: 'wander-stop-tip' })
        m.bindPopup(
          (() => {
            const el = L.DomUtil.create('div', '')
            el.innerHTML = buildStopPopupHtml(s, ls, pFmt)
            return el
          })(),
          { maxWidth: 300, className: 'wander-road-popup' }
        )
        m.addTo(group)
        requestAnimationFrame(() => {
          const el = m.getElement?.()
          if (el) {
            el.setAttribute('data-stop-type', s.stopType || 'waypoint')
            el.setAttribute('aria-label', `${tLabel}: ${s.name || ''}`.trim())
          }
        })
      }
    }

    if (line || (stops && stops.some((x) => x.lat != null && x.lng != null))) {
      map.fitBounds(toBounds, { padding: [36, 36], maxZoom: 12 })
    } else {
      map.setView([41.2, 74.6], 6)
      const southWest = L.latLng(KG_SOUTH_WEST[0], KG_SOUTH_WEST[1])
      const northEast = L.latLng(KG_NORTH_EAST[0], KG_NORTH_EAST[1])
      map.fitBounds(L.latLngBounds(southWest, northEast), { padding: [12, 12] })
    }
  }, [polyline, stops, labels, mapPointLabel])

  return (
    <>
      <style>
        {`
        /* Не дать z-index панелям Leaflet (до 1000) перекрывать sticky header (z-100) при скролле */
        .road-route-map-shell { position: relative; z-index: 0; isolation: isolate; contain: layout; overflow: hidden; }
        .road-route-map-shell .leaflet-container { position: relative; z-index: 0 !important; }
        .road-route-map-shell .leaflet-pane { z-index: 1 !important; }
        .road-route-map-shell .leaflet-tile-pane { z-index: 1 !important; }
        .road-route-map-shell .leaflet-overlay-pane { z-index: 2 !important; }
        .road-route-map-shell .leaflet-shadow-pane { z-index: 3 !important; }
        .road-route-map-shell .leaflet-marker-pane { z-index: 4 !important; }
        .road-route-map-shell .leaflet-tooltip-pane { z-index: 5 !important; }
        .road-route-map-shell .leaflet-popup-pane { z-index: 6 !important; }
        .road-route-map-shell .leaflet-map-pane canvas { z-index: 1 !important; }
        .road-route-map-shell .leaflet-map-pane svg { z-index: 2 !important; }
        .road-route-map-shell .leaflet-top,
        .road-route-map-shell .leaflet-bottom { z-index: 7 !important; }
        .road-route-map-shell .leaflet-zoom-box { z-index: 6 !important; }
        .wander-stop-tip { background: rgba(15, 23, 42, 0.96) !important; color: #e2e8f0; border: 1px solid rgba(148, 163, 184, 0.35) !important; border-radius: 8px; padding: 4px 8px; font-size: 11px; max-width: 220px; white-space: normal; box-shadow: 0 4px 12px rgba(0,0,0,0.35); }
        .leaflet-tooltip.wander-stop-tip::before { border-top-color: rgba(15, 23, 42, 0.96) !important; }
        .wander-road-popup .leaflet-popup-content-wrapper { background: #0f172a; color: #e2e8f0; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); box-shadow: 0 8px 24px rgba(0,0,0,0.45); }
        .wander-road-popup .leaflet-popup-tip { background: #0f172a; border: 1px solid rgba(255,255,255,0.08); }
        .wander-road-popup .leaflet-popup-content { margin: 12px 14px; min-width: 200px; max-width: 280px; }
        .wander-road-popup .wr .b { display: inline-block; font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #5eead4; margin-bottom: 6px; border: 1px solid rgba(94, 234, 212, 0.35); padding: 2px 8px; border-radius: 9999px; }
        .wander-road-popup .wr .h { font-size: 15px; font-weight: 600; line-height: 1.3; color: #f8fafc; margin-bottom: 4px; }
        .wander-road-popup .wr .n { font-size: 11px; color: #94a3b8; margin-bottom: 8px; }
        .wander-road-popup .wr .t { font-size: 12px; color: #cbd5e1; margin: 4px 0 8px; }
        .wander-road-popup .wr .d { font-size: 12px; color: #a5b4fc; margin: 0 0 6px; }
        .wander-road-popup .wr .c { font-size: 13px; color: #e2e8f0; margin: 6px 0; line-height: 1.45; }
        .wander-road-popup .wr .g { font-size: 10px; color: #64748b; font-family: ui-monospace, monospace; margin-top: 6px; }
        `}
      </style>
      <div
        className={`road-route-map-shell w-full min-h-0 rounded-xl border border-white/10 ${className}`}
      >
        <div ref={ref} className="h-[min(55vh,420px)] min-h-[220px] w-full" />
      </div>
    </>
  )
}
