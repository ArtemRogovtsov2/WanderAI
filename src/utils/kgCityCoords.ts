export interface CityMapView {
  lat: number
  lon: number
  zoom: number
}

/** Примерные координаты для центра карты (OpenStreetMap). */
export const KG_CITY_COORDS: Record<string, CityMapView> = {
  Бишкек: { lat: 42.8746, lon: 74.5698, zoom: 12 },
  Ош: { lat: 40.5283, lon: 72.7985, zoom: 12 },
  Каракол: { lat: 42.4907, lon: 78.3936, zoom: 11 },
  Нарын: { lat: 41.4289, lon: 76.0118, zoom: 11 },
  'Джалал-Абад': { lat: 40.9375, lon: 72.9862, zoom: 12 },
  Талас: { lat: 42.5229, lon: 72.2428, zoom: 12 },
  Токмок: { lat: 42.8419, lon: 75.3015, zoom: 12 },
  'Чолпон-Ата': { lat: 42.6498, lon: 77.0822, zoom: 11 },
  Балыкчы: { lat: 42.4608, lon: 76.1871, zoom: 11 },
}

export function getCityMapView(cityName: string | null | undefined): CityMapView {
  if (!cityName) return { lat: 41.5, lon: 74.5, zoom: 6 }
  const key = Object.keys(KG_CITY_COORDS).find((k) => k.toLowerCase() === cityName.trim().toLowerCase())
  return key ? KG_CITY_COORDS[key]! : { lat: 41.5, lon: 74.5, zoom: 7 }
}
