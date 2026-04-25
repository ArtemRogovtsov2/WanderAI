/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Базовый URL бэкенда чата (без слэша), если не используется относительный /api/chat */
  readonly VITE_CHAT_API_BASE?: string
  /** `true` / `1` — туры, чаты и auth через Postgres API */
  readonly VITE_WANDERAI_USE_BACKEND?: string
  /** Полный origin бэка; пусто — тот же origin (прокси Vite) */
  readonly VITE_WANDERAI_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
