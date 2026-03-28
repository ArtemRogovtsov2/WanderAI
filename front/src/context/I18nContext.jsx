import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DICTS, LANGS } from '../i18n/dictionaries.js'

const STORAGE_KEY = 'wanderai_lang'

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY)
      if (s && LANGS.includes(s)) return s
    } catch {
      /* ignore */
    }
    return 'ru'
  })

  const setLang = useCallback((next) => {
    if (!LANGS.includes(next)) return
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  const t = DICTS[lang] || DICTS.ru

  useEffect(() => {
    const html = t.htmlLang || 'ru'
    document.documentElement.lang = html
  }, [t])

  const value = useMemo(() => ({ lang, setLang, t, langs: LANGS }), [lang, setLang, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
