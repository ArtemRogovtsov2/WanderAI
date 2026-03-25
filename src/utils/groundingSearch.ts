const SEARCH_PATH = '/api/tavily-search'
const MAX_QUERY_LEN = 420
const MAX_SNIPPET_TOTAL = 4800

export interface GroundingParams {
  city: string
  dates: string
  budget?: string
  interests: string
  userMessage?: string
  budgetHint?: string
  days?: number
  companionsLabel?: string
  activityLabels?: string[]
}

function buildQuery(params: GroundingParams): string {
  const {
    city,
    dates,
    budget,
    budgetHint,
    interests,
    days,
    companionsLabel,
    activityLabels,
    userMessage,
  } = params

  const act =
    Array.isArray(activityLabels) && activityLabels.length ? activityLabels.join(', ') : ''
  const parts = [
    'Кыргызстан',
    city,
    'туризм путеводитель цены сом KGS',
    'маршрут транспорт такси маршрутки расстояния',
    'достопримечательности где поесть отели',
    dates,
    days != null ? `${days} дней` : '',
    budgetHint || (budget && String(budget) ? `${budget} сом` : ''),
    companionsLabel,
    act.slice(0, 100),
    typeof interests === 'string' ? interests.slice(0, 120) : '',
  ]
  const user = (userMessage || '').trim()
  const skipLongBootstrap =
    user.includes('Начни диалог') || user.includes('поприветствуй путешественника')
  if (user && !skipLongBootstrap) {
    parts.push(user.slice(0, 200))
  }
  return parts
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_QUERY_LEN)
}

interface TavilyResult {
  title?: string
  url?: string
  content?: string
}

interface TavilyResponse {
  results?: TavilyResult[]
  error?: string
}

function formatResults(data: TavilyResponse): string {
  const results = data?.results
  if (!Array.isArray(results) || results.length === 0) return ''

  const lines: string[] = []
  let used = 0
  for (let i = 0; i < results.length; i++) {
    const r = results[i]
    const title = r.title || 'Без названия'
    const url = r.url || ''
    const raw = (r.content || '').replace(/\s+/g, ' ').trim()
    const chunk = raw.slice(0, 650)
    const block = `[${i + 1}] ${title}\nURL: ${url}\n${chunk}`
    if (used + block.length > MAX_SNIPPET_TOTAL) break
    lines.push(block)
    used += block.length + 2
  }

  if (!lines.length) return ''

  return `## Материалы веб-поиска (часть ссылок может быть на английском)
${lines.join('\n\n')}

Используй факты по смыслу для Кыргызстана и поездки; цены и часы оценивай осторожно. Если что-то противоречит анкете — упомяни кратко. Не придумывай URL. Для пользователя формулируй по-русски.`
}

/**
 * Блок для дополнения системного промпта (веб-поиск), или пустая строка.
 */
export async function fetchGroundingContext(params: GroundingParams): Promise<string> {
  if (import.meta.env.VITE_ENABLE_WEB_SEARCH === 'false') return ''

  const query = buildQuery(params)
  if (!query) return ''

  try {
    const res = await fetch(SEARCH_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        search_depth: 'advanced',
        max_results: 8,
        topic: 'general',
        country: 'kyrgyzstan',
      }),
    })

    if (!res.ok) return ''

    const data = (await res.json()) as TavilyResponse
    if (data.error) return ''

    return formatResults(data)
  } catch {
    return ''
  }
}
