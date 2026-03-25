# WanderAI

Планировщик поездок по Кыргызстану: лендинг с анкетой (`src/components/planner/`), чат с ИИ, структурированный маршрут (JSON), карта (Leaflet / OpenStreetMap). Состояние поездки и переписки сохраняется в `localStorage`.

## Стек

- React 19, Vite 8, Tailwind CSS 4  
- Gemini (основной канал) и OpenRouter с цепочкой моделей (запасной канал)  
- Tavily — веб-поиск для контекста в промпте (через `/api/tavily-search`)  
- Геокодинг: прокси `/api/geocode` → Nominatim  

## Быстрый старт

Рабочая папка проекта — **`WanderAI-main/WanderAI-main`** (внутренняя, где лежат `package.json`, `src/`, `vite.config.js`).

```bash
cd WanderAI-main
npm install
cp .env.example .env
# Заполните ключи в .env (см. комментарии в .env.example)
npm run dev
```

Откройте в браузере адрес из терминала, обычно **http://localhost:5173/**. Не открывайте `index.html` двойным щелчком — приложение собирается только через Vite.

Если архив распакован так, что снаружи и внутри папка называется `WanderAI-main`, можно запускать из **внешней** папки:

```bash
npm run setup
npm run dev
```

(скрипты проксируют команды во вложенный проект.)

### Сайт не открывается

1. Убедитесь, что команда `npm run dev` запущена и в терминале есть строка `Local: http://localhost:…` — пока процесс работает, вкладку с этим URL не закрывайте.
2. Ошибка `Could not read package.json` — вы не в той папке; перейдите во внутренний `WanderAI-main` или используйте `npm run dev` из внешней папки (см. выше).
3. Порт занят — Vite сам предложит другой порт; откройте именно тот URL, который он выведет.
4. Запрос брандмауэра Windows для Node.js — для работы на этом ПК разрешите доступ **частной сети** или откройте `http://127.0.0.1:5173` вместо `localhost`.

Локально Vite поднимает прокси для Tavily и геокодинга (см. `vite.config.js`). На [Vercel](https://vercel.com) и [Netlify](https://netlify.com) используйте те же переменные окружения, что и в `.env.example`, плюс готовые обработчики в `api/` и `netlify/functions/`.

## Скрипты

| Команда        | Назначение              |
|----------------|-------------------------|
| `npm run dev`  | Разработка (HMR)        |
| `npm run build`| Сборка в `dist/`        |
| `npm run preview` | Просмотр production-сборки |
| `npm run lint` | ESLint                  |
| `npm run typecheck` | Проверка TypeScript (`src/**/*.ts`) |
| `npm run test` | Vitest (watch)          |
| `npm run test:run` | Vitest один прогон   |

Утилиты в `src/utils` переведены на **TypeScript**; UI по-прежнему на `.jsx`. Критичная логика (парсинг маршрута, даты, персист) покрыта **unit-тестами** (`*.test.ts`).

## Структура

- `src/App.jsx` — лендинг-планировщик → экран плана  
- `src/components/planner/PlannerPage.jsx` — маркетинговая страница, форма, блоки по ТЗ  
- `src/components/PlanShell.jsx` — чат + вкладки маршрут / карта / переписка  
- `src/hooks/useChat.js` — запросы к Gemini / OpenRouter, стриминг, grounding  
- `src/utils/parseItinerary.ts` — извлечение JSON маршрута из ответа модели  
- `src/utils/wanderaiPersist.ts` — ключ сессии и сохранение в `localStorage`  

## Лицензия

Приватный проект (`"private": true` в `package.json`).
