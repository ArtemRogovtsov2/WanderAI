/**
 * Юридические тексты по языку интерфейса (fallback: ru).
 */
import { LEGAL_DOC_META as RU_META, LEGAL_SECTIONS as RU_SEC, LEGAL_DOC_IDS } from './legalRu.js'
import { LEGAL_DOC_META as EN_META, LEGAL_SECTIONS as EN_SEC } from './legalEn.js'
import { LEGAL_DOC_META as KY_META, LEGAL_SECTIONS as KY_SEC } from './legalKy.js'

export { LEGAL_DOC_IDS }

/** @param {'ru' | 'en' | 'ky' | string} lang */
export function getLegalContent(lang) {
  if (lang === 'en') return { meta: EN_META, sections: EN_SEC }
  if (lang === 'ky') return { meta: KY_META, sections: KY_SEC }
  return { meta: RU_META, sections: RU_SEC }
}
