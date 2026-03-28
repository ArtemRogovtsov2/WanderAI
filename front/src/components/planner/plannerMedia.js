/** Локальные фото и логотип из папки assets (алиас @assets → ../assets). */
import logoUrl from '@assets/logo.png'
import heroHomeWebp from '@assets/hero-home.webp'
import heroIssykKulAsset from '@assets/Ыссык-куль.jpg'

const IMAGE_MODULES = import.meta.glob('@assets/*.{jpg,jpeg,JPG,png}', { eager: true, import: 'default' })

function pathBasename(p) {
  const s = String(p).replace(/\\/g, '/')
  return s.split('/').pop() || ''
}

/** Ключ файла без расширения: нижний регистр, «ё»→«е», _ → - */
function stemKey(filename) {
  const base = pathBasename(filename).replace(/\.(jpe?g|png)$/i, '')
  return base
    .normalize('NFC')
    .replace(/ё/g, 'е')
    .replace(/_/g, '-')
    .toLowerCase()
}

/** Индекс: стем → url (без logo). */
function buildImageCatalog() {
  /** @type {Record<string, string>} */
  const byStem = {}
  for (const fullPath of Object.keys(IMAGE_MODULES)) {
    const file = pathBasename(fullPath)
    if (/^logo\./i.test(file)) continue
    const url = IMAGE_MODULES[fullPath]
    if (typeof url !== 'string') continue
    byStem[stemKey(file)] = url
  }
  return byStem
}

const BY_STEM = buildImageCatalog()

/**
 * Первый подходящий файл по списку возможных «стемов» имени (латиница / кириллица).
 * @param {string[]} stems
 */
function urlForStems(stems) {
  for (const raw of stems) {
    const k = stemKey(raw)
    if (BY_STEM[k]) return BY_STEM[k]
  }
  return null
}

/** Если точного стема нет — ищем ключ по подстроке (длинные имена файлов). */
function firstUrlByKeyPredicate(pred, used) {
  for (const [key, u] of Object.entries(BY_STEM)) {
    if (!u || used.has(u)) continue
    if (pred(key)) return u
  }
  return null
}

/** Приоритеты имён в assets для каждой карточки (без повторов одного URL на разных карточках). */
const DESTINATION_STEM_GROUPS = {
  issyk_kul: [
    'иссык-куль',
    'issykkul',
    'issyk-kul',
    'issyk kul',
    'иссык куль',
    'issyk',
  ],
  song_kul: ['сон-кель', 'son-kol', 'son kul', 'song-kol', 'song kul'],
  ala_archa: [
    'ала-арча',
    'ala-archa',
    'ala archa',
    'национальный парк ала-арча вид на ущелье вид выше солнечно',
    'ala-archa-park',
  ],
  osh: ['ош', 'osh'],
  arslanbob: ['арсланбоб', 'arslanbob', 'arslonbob', 'арслонбоб', 'arslan-bob'],
  naryn: ['таш-рабат', 'tash-rabat', 'tash rabat', 'tash-rabat-1', 'tash_rabat-1', 'naryn-tash-rabat', 'naryn'],
}

const SLUG_ORDER = ['issyk_kul', 'song_kul', 'ala_archa', 'osh', 'arslanbob', 'naryn']

function assignUniqueDestinationImages() {
  /** @type {Record<string, string>} */
  const out = {}
  const used = new Set()

  const fuzzy = {
    issyk_kul: (k) =>
      k.includes('иссык') || k.includes('issykkul') || k.includes('issyk-kul') || k.includes('issyk'),
    song_kul: (k) => k.includes('сон-кел') || k.includes('son-kol') || k.includes('song'),
    ala_archa: (k) =>
      k.includes('ала-арча') || k.includes('ala-archa') || (k.includes('ала') && k.includes('арча')),
    osh: (k) => k === 'ош' || k === 'osh',
    arslanbob: (k) =>
      k.includes('арслан') || k.includes('арслон') || k.includes('arslan') || k.includes('arslon'),
    naryn: (k) =>
      k.includes('таш') ||
      k.includes('рабат') ||
      k.includes('tash') ||
      k.includes('rabat') ||
      k.includes('naryn'),
  }

  for (const slug of SLUG_ORDER) {
    const stems = DESTINATION_STEM_GROUPS[slug] || []
    let picked = null
    for (const raw of stems) {
      const k = stemKey(raw)
      const u = BY_STEM[k]
      if (u && !used.has(u)) {
        picked = u
        break
      }
    }
    if (!picked && fuzzy[slug]) {
      picked = firstUrlByKeyPredicate(fuzzy[slug], used)
    }
    out[slug] = picked || ''
    if (picked) used.add(picked)
  }

  const pool = [...new Set(Object.values(BY_STEM))].filter((u) => u && !used.has(u))
  for (const slug of SLUG_ORDER) {
    if (out[slug]) continue
    const next = pool.shift()
    if (next) {
      out[slug] = next
      used.add(next)
    }
  }

  return out
}

const DEST = assignUniqueDestinationImages()

export const LOGO_SRC = logoUrl
export const DESTINATION_SLUGS = SLUG_ORDER

export const DESTINATION_IMAGES = {
  issyk_kul: DEST.issyk_kul,
  song_kul: DEST.song_kul,
  ala_archa: DEST.ala_archa,
  osh: DEST.osh,
  arslanbob: DEST.arslanbob,
  naryn: DEST.naryn,
}

const firstUrl = (...cands) => cands.find(Boolean) || logoUrl

/** Герой главной: приоритет — отдельное фото Иссык-Куля, иначе Сон-Куль, иначе любой кадр. */
export const HERO_IMAGE = firstUrl(DEST.issyk_kul, DEST.song_kul, Object.values(DEST).find(Boolean))

/** Фон hero главной: выбранный кадр (hero-home.webp); запасной — Иссык-Куль и каталог. */
export const HOME_HERO_BG = firstUrl(heroHomeWebp, heroIssykKulAsset, DEST.issyk_kul, DEST.song_kul, HERO_IMAGE)

/** Фон hero планировщика и совместимость: Иссык-Куль и каталог. */
export const HERO_ISSYK_KUL_BG = firstUrl(heroIssykKulAsset, DEST.issyk_kul, DEST.song_kul, HERO_IMAGE)

/** CTA-блок: Таш-Рабат; запасной вариант — другой не повторяющийся кадр. */
export const REGISTRATION_BG = firstUrl(DEST.naryn, DEST.ala_archa, HERO_IMAGE)

/** Секция планировщика: Сулайман-Тоо; иначе Ош. */
export const PLANNER_HERO_EXTRA = firstUrl(
  urlForStems(['сулайман-тоо', 'sulayman', 'sulayman-too', 'suleiman']),
  DEST.osh,
  HERO_IMAGE
)

export const COLLAGE = [
  { src: firstUrl(DEST.song_kul, HERO_IMAGE), slug: 'sonKul' },
  { src: firstUrl(DEST.ala_archa, HERO_IMAGE), slug: 'alaArcha' },
  { src: firstUrl(DEST.osh, HERO_IMAGE), slug: 'osh' },
]
