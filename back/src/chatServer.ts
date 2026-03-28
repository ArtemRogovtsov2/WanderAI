/**
 * Express API чата — тот же контракт, что main.py + api/chat.js.
 * OPENAI_API_KEY: сначала Chat-gpt/.env, затем back/.env, затем cwd.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { completeOpenAIChat, parseChatApiJson } from './openai/openaiChatService.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const chatGptEnv = path.join(repoRoot, 'Chat-gpt', '.env')
const backEnv = path.resolve(__dirname, '..', '.env')

dotenv.config({ path: chatGptEnv })
dotenv.config({ path: backEnv })
dotenv.config({ path: path.join(repoRoot, '.env') })

const PORT = Number(process.env.CHAT_SERVER_PORT || 8787)
const app = express()

app.use(
  cors({
    origin: true,
    credentials: true,
  })
)
app.use(express.json({ limit: '512kb' }))

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey) {
    res.status(500).json({
      error:
        'OPENAI_API_KEY is not configured. Add it to Chat-gpt/.env or back/.env (see README).',
    })
    return
  }

  const rawStr =
    typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})
  const parsed = parseChatApiJson(rawStr)
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error })
    return
  }

  const result = await completeOpenAIChat(apiKey, parsed.body)
  if ('error' in result) {
    res.status(502).json({ error: result.error })
    return
  }

  res.status(200).json({ content: result.content })
})

app.listen(PORT, () => {
  console.log(`[wanderai-back] http://127.0.0.1:${PORT}  POST /api/chat  (key: Chat-gpt/.env)`)
})
