/**
 * Превью места: Wikimedia Commons, затем Openverse (CC-фото из Flickr и др., без ключа).
 * Подбирается по mapQuery / названию и городу.
 */

const API = 'https://commons.wikimedia.org/w/api.php'
const OPENVERSE = 'https://api.openverse.org/v1/images/'
const cache = new Map<string, string | null>()
const inflight = new Map<string, Promise<string | null>>()

function uniqQueries(mapQuery: string, title: string, city: string): string[] {
  const out: string[] = []
  const push = (s: string | null | undefined) => {
    const t = String(s || '')
      .replace(/\s+/g, ' ')
      .trim()
    if (t && !out.includes(t)) out.push(t.slice(0, 200))
  }
  push(mapQuery)
  push([title, city, 'Кыргызстан'].filter(Boolean).join(' '))
  push([title, city].filter(Boolean).join(' '))
  if (city) push(`${title || mapQuery || ''} ${city} Kyrgyzstan`)
  if (city) push(`${title || mapQuery || ''} ${city} travel`)
  return out
}

interface WikiImageInfo {
  mime?: string
  thumburl?: string
  url?: string
}

interface WikiPage {
  imageinfo?: WikiImageInfo[]
}

function pickThumb(pages: Record<string, WikiPage> | null | undefined): string | null {
  if (!pages || typeof pages !== 'object') return null
  for (const page of Object.values(pages)) {
    const ii = page?.imageinfo?.[0]
    if (!ii) continue
    const mime = String(ii.mime || '').toLowerCase()
    if (mime.includes('svg')) continue
    const u = ii.thumburl || ii.url
    if (typeof u === 'string' && u.startsWith('https://upload.wikimedia.org')) return u
    if (typeof u === 'string' && u.startsWith('https://')) return u
  }
  return null
}

interface OpenverseResult {
  mature?: boolean
  url?: string
  thumbnail?: string
}

async function openverseOnce(searchTerm: string): Promise<string | null> {
  const u = new URL(OPENVERSE)
  u.searchParams.set('q', searchTerm.slice(0, 200))
  u.searchParams.set('page_size', '8')
  u.searchParams.set('mature', 'false')

  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(u.toString(), { signal: ctrl.signal })
    if (!res.ok) return null
    const data = (await res.json()) as { results?: OpenverseResult[] }
    const results = Array.isArray(data.results) ? data.results : []
    for (const r of results) {
      if (r?.mature) continue
      const url = typeof r.url === 'string' ? r.url : ''
      const thumb = typeof r.thumbnail === 'string' ? r.thumbnail : ''
      const pick = url.startsWith('https://') ? url : thumb.startsWith('https://') ? thumb : ''
      if (pick) return pick
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

interface CommonsQueryResponse {
  query?: { pages?: Record<string, WikiPage> }
}

async function searchOnce(searchTerm: string): Promise<string | null> {
  const u = new URL(API)
  u.searchParams.set('action', 'query')
  u.searchParams.set('generator', 'search')
  u.searchParams.set('gsrsearch', searchTerm)
  u.searchParams.set('gsrnamespace', '6')
  u.searchParams.set('gsrlimit', '10')
  u.searchParams.set('prop', 'imageinfo')
  u.searchParams.set('iiprop', 'url|thumburl|mime')
  u.searchParams.set('iiurlwidth', '480')
  u.searchParams.set('format', 'json')
  u.searchParams.set('origin', '*')

  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(u.toString(), { signal: ctrl.signal })
    if (!res.ok) return null
    const data = (await res.json()) as CommonsQueryResponse
    return pickThumb(data.query?.pages)
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}

export interface CommonsThumbParams {
  mapQuery?: string
  title?: string
  city?: string
}

/**
 * https URL превью или null
 */
export async function resolveCommonsThumbnail(p: CommonsThumbParams): Promise<string | null> {
  const { mapQuery = '', title = '', city = '' } = p
  const queries = uniqQueries(mapQuery, title, city)
  if (!queries.length) return null

  const cacheKey = queries.join('\x01').toLowerCase().slice(0, 400)
  if (cache.has(cacheKey)) return cache.get(cacheKey) ?? null
  if (inflight.has(cacheKey)) return inflight.get(cacheKey)!

  const promise = (async () => {
    try {
      for (const q of queries) {
        try {
          const url = await searchOnce(q)
          if (url) return url
        } catch {
          /* сеть / таймаут / CORS */
        }
      }
      for (const q of queries) {
        try {
          const url = await openverseOnce(q)
          if (url) return url
        } catch {
          /* лимит Openverse / сеть */
        }
      }
      return null
    } finally {
      inflight.delete(cacheKey)
    }
  })()

  inflight.set(cacheKey, promise)
  const result = await promise
  cache.set(cacheKey, result)
  return result
}
