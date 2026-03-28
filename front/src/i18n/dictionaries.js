import { ruDict } from './ruDict.js'
import { enDict } from './enDict.js'
import { kyDict } from './kyDict.js'

export const DICTS = {
  ru: ruDict,
  en: enDict,
  ky: kyDict,
}

export const LANGS = ['ru', 'ky', 'en']

export function interpolate(template, vars) {
  if (!template) return ''
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    vars[k] != null ? String(vars[k]) : ''
  )
}
