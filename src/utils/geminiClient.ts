/**
 * Google AI Gemini (Generative Language API), первичный провайдер при наличии VITE_GEMINI_API_KEY.
 * @see https://ai.google.dev/api/rest
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta'

export interface GeminiChatMessage {
  role: string
  content?: string
}

interface GeminiPart {
  text: string
}

interface GeminiContent {
  role: string
  parts: GeminiPart[]
}

function splitSystemAndContents(openAiStyle: GeminiChatMessage[]): {
  systemInstruction: { parts: GeminiPart[] } | undefined
  contents: GeminiContent[]
} {
  const systemBits: string[] = []
  const contents: GeminiContent[] = []
  for (const m of openAiStyle) {
    if (!m || typeof m !== 'object') continue
    const text = String(m.content ?? '')
    if (m.role === 'system') {
      if (text.trim()) systemBits.push(text.trim())
      continue
    }
    if (m.role === 'user') {
      contents.push({ role: 'user', parts: [{ text }] })
    } else if (m.role === 'assistant') {
      contents.push({ role: 'model', parts: [{ text }] })
    }
  }
  const systemInstruction =
    systemBits.length > 0 ? { parts: [{ text: systemBits.join('\n\n') }] } : undefined
  return { systemInstruction, contents }
}

interface GeminiResponseShape {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
}

function extractTextFromResponse(data: unknown): string {
  const d = data as GeminiResponseShape
  const parts = d?.candidates?.[0]?.content?.parts
  if (!Array.isArray(parts)) return ''
  return parts.map((p) => (typeof p.text === 'string' ? p.text : '')).join('')
}

function parseGeminiErrorBody(raw: string, status: number): string {
  try {
    const j = JSON.parse(raw) as { error?: { message?: string } }
    return j.error?.message || raw.slice(0, 400)
  } catch {
    return raw?.slice(0, 400) || `HTTP ${status}`
  }
}

async function readGeminiSseStream(
  response: Response,
  onDelta: (acc: string) => void
): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) throw new Error('gemini-stream-no-body')

  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let lineEnd: number
    while ((lineEnd = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, lineEnd).replace(/\r$/, '').trim()
      buffer = buffer.slice(lineEnd + 1)
      if (!line.startsWith('data:')) continue
      const payload = line.slice(5).trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload) as unknown
        const piece = extractTextFromResponse(json)
        if (piece) {
          full += piece
          onDelta(full)
        }
      } catch {
        /* пропуск битых чанков */
      }
    }
  }

  return full
}

interface GenerateBody {
  contents: GeminiContent[]
  generationConfig: { maxOutputTokens: number; temperature: number }
  systemInstruction?: { parts: GeminiPart[] }
}

export async function fetchGeminiCompletion(
  messages: GeminiChatMessage[],
  maxOutputTokens: number,
  useStream: boolean,
  apiKey: string,
  onStreamDelta?: (text: string) => void
): Promise<string> {
  const model =
    import.meta.env.VITE_GEMINI_MODEL?.trim() ||
    import.meta.env.VITE_GEMINI_CHAT_MODEL?.trim() ||
    'gemini-2.0-flash'

  const { systemInstruction, contents } = splitSystemAndContents(messages)
  if (contents.length === 0) {
    throw new Error('gemini-no-user-content')
  }

  const maxOut = Math.min(Math.max(Number(maxOutputTokens) || 4096, 256), 8192)

  const requestBody: GenerateBody = {
    contents,
    generationConfig: {
      maxOutputTokens: maxOut,
      temperature: 0.65,
    },
  }
  if (systemInstruction) {
    requestBody.systemInstruction = systemInstruction
  }

  const keyQ = encodeURIComponent(apiKey)

  if (useStream && onStreamDelta) {
    const url = `${GEMINI_BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?key=${keyQ}&alt=sse`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    })
    if (!res.ok) {
      const t = await res.text()
      throw new Error(parseGeminiErrorBody(t, res.status))
    }
    const full = await readGeminiSseStream(res, onStreamDelta)
    const trimmed = full.trim()
    if (!trimmed) throw new Error('gemini-empty-stream')
    return full
  }

  const url = `${GEMINI_BASE}/models/${encodeURIComponent(model)}:generateContent?key=${keyQ}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  })
  const raw = await res.text()
  if (!res.ok) {
    throw new Error(parseGeminiErrorBody(raw, res.status))
  }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error(raw.slice(0, 200))
  }
  const text = extractTextFromResponse(data)
  if (!String(text).trim()) {
    throw new Error('gemini-empty-response')
  }
  if (onStreamDelta) onStreamDelta(text)
  return text
}

export function getGeminiApiKey(): string {
  return import.meta.env.VITE_GEMINI_API_KEY?.trim() || ''
}
