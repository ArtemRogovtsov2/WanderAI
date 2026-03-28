/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Базовый URL бэкенда чата (без слэша), если не используется относительный /api/chat */
  readonly VITE_CHAT_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
