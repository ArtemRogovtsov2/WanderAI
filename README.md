# WanderAI

Монорепозиторий: **`front/`** (React + Vite), **`back/`** (Express, чат OpenAI), **`Chat-gpt/`** (ключ и пример на Python).

## Ключ API

Создайте файл **`Chat-gpt/.env`**:

```env
OPENAI_API_KEY=sk-...
```

Тот же формат, что в `Chat-gpt/main.py` (`load_dotenv()`). Бэкенд читает **сначала** `Chat-gpt/.env`, затем `back/.env`, затем `.env` в корне проекта.

## Запуск локально

Из папки **`WanderAI-main/WanderAI-main`** (где лежат `front/`, `back/`, `package.json`):

```bash
npm run setup
npm run dev
```

Поднимутся **back** (порт **8787**, `POST /api/chat`) и **front** (Vite, обычно http://localhost:5173). Запросы с фронта на `/api/chat` проксируются на Express.

Отдельно: `npm run server:dev` (только back) или `npm run vite` (только front — чат не заработает без back).

## Сборка фронта

```bash
npm run build
```

(собирает `front/dist/`)

## Структура

| Папка | Назначение |
|--------|------------|
| `front/` | UI, `src/`, `vite.config.ts`, `api/chat.js` (Vercel), `netlify/` |
| `back/` | `src/chatServer.ts`, `src/openai/*` — логика как в `main.py` |
| `Chat-gpt/` | `main.py`, **`.env` с ключом** |

## Скрипты (корень репозитория)

| Команда | Назначение |
|---------|------------|
| `npm run setup` | `npm install` в корне, `front`, `back` |
| `npm run dev` | back + front |
| `npm run build` | production-сборка front |
| `npm run typecheck` | TypeScript front + back |
| `npm run test:run` | тесты front |

## С внешней папки `Desktop/WanderAI-main`

```bash
npm run setup
npm run dev
```

(скрипты проксируют во вложенный `WanderAI-main`.)
