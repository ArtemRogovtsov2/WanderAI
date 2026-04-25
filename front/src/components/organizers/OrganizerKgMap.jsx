import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/**
 * Leaflet, только территория КР (приблизительные границы; для визуального планирования).
 */
const KG_SOUTH_WEST = [39.0, 69.2]
const KG_NORTH_EAST = [43.4, 80.4]
const CENTER = [41.2, 74.6]
const DEFAULT_Z = 6

export default function OrganizerKgMap({ className = '' }) {
  const ref = useRef(/** @type {HTMLDivElement | null} */ (null))
  const mapRef = useRef(/** @type {L.Map | null} */ (null))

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
    }).setView(CENTER, DEFAULT_Z)
    map.fitBounds(bounds, { padding: [12, 12] })

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution:
        '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(map)

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  return <div ref={ref} className={`h-[min(70vh,520px)] w-full rounded-2xl border border-white/10 ${className}`} />
}
