/**
 * Express: OpenAI чат, аналитика, Auth/туры/треды/платежи (при DATABASE_URL + JWT).
 * OPENAI_API_KEY: Chat-gpt/.env, back/.env, корень репо.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import dotenv from 'dotenv'
import express, { type Request, type Response, type NextFunction } from 'express'
import { completeOpenAIChat, parseChatApiJson } from './openai/openaiChatService.js'
import { authRouter } from './routes/authRoutes.js'
import { tourRouter } from './routes/tourRoutes.js'
import { threadRouter } from './routes/threadRoutes.js'
import { analyticsRouter } from './routes/analyticsRoutes.js'
import { paymentIntentRouter, paymentWebhookHandler } from './routes/paymentRoutes.js'
import { fintechRouter } from './routes/fintechRoutes.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const chatGptEnv = path.join(repoRoot, 'Chat-gpt', '.env')
const backEnv = path.resolve(__dirname, '..', '.env')

dotenv.config({ path: chatGptEnv })
dotenv.config({ path: backEnv })
dotenv.config({ path: path.join(repoRoot, '.env') })

const PORT = Number(process.env.CHAT_SERVER_PORT || 8787)
const app = express()
const hasDb = Boolean(process.env.DATABASE_URL?.trim())
const hasJwt = Boolean(
  process.env.JWT_ACCESS_SECRET?.trim() && process.env.JWT_REFRESH_SECRET?.trim()
)
const hasRestApi = hasDb && hasJwt

app.use(
  cors({
    origin: true,
    credentials: true,
  })
)

app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  (req, res, next) => {
    if (!hasRestApi) {
      res.status(503).json({ error: 'Database and JWT not fully configured' })
      return
    }
    void paymentWebhookHandler(req, res, next)
  }
)

app.use(express.json({ limit: '2mb' }))

function needDbAndJwt(_req: Request, res: Response, next: NextFunction) {
  if (!hasRestApi) {
    if (!hasDb) {
      res.status(503).json({ error: 'Set DATABASE_URL (see back/.env.example and docker-compose).' })
    } else {
      res.status(503).json({ error: 'Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET.' })
    }
    return
  }
  next()
}

function analyticsFallback(req: Request, res: Response) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    if (process.env.NODE_ENV !== 'test') {
      console.log(
        '[wanderai-analytics]',
        new Date().toISOString(),
        JSON.stringify(body).slice(0, 2000)
      )
    }
    res.status(204).end()
  } catch {
    res.status(400).json({ error: 'bad request' })
  }
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, database: hasDb, restApi: hasRestApi })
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

if (hasDb && hasJwt) {
  app.use('/api/analytics', analyticsRouter)
} else {
  app.post('/api/analytics', analyticsFallback)
}

if (hasRestApi) {
  app.use('/api/auth', needDbAndJwt, authRouter)
  app.use('/api/tours', needDbAndJwt, tourRouter)
  app.use('/api/threads', needDbAndJwt, threadRouter)
  app.use('/api/payments', needDbAndJwt, paymentIntentRouter)
  app.use('/api/fintech', needDbAndJwt, fintechRouter)
} else {
  const noApi: express.RequestHandler = (_req, res) => {
    res
      .status(503)
      .json({ error: hasDb ? 'Set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET' : 'Set DATABASE_URL' })
  }
  app.use('/api/auth', noApi)
  app.use('/api/tours', noApi)
  app.use('/api/threads', noApi)
  app.post('/api/payments/intent', noApi)
  app.use('/api/fintech', noApi)
}

app.listen(PORT, () => {
  const extra = hasRestApi
    ? '  /api/auth /api/tours /api/threads /api/payments /api/fintech (DB+JWT)'
    : '  (add DATABASE_URL+JWT for REST API)'
  console.log(`[wanderai-back] http://127.0.0.1:${PORT}  POST /api/chat  POST /api/analytics  ${extra}`)
})
