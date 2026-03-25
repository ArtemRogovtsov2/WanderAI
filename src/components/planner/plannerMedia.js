/** Изображения с Wikimedia Commons (можно заменить на свои CDN). */

export const HERO_IMAGE =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Issyk_Kul%2C_Kyrgyzstan.jpg/1600px-Issyk_Kul%2C_Kyrgyzstan.jpg'

const SON_KUL =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Song_Kol_2015.jpg/800px-Song_Kol_2015.jpg'
const ALA_ARCHA =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Ala_Archa_river.jpg/800px-Ala_Archa_river.jpg'
const OSH =
  'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Osh_sulayman_too.jpg/800px-Osh_sulayman_too.jpg'

export const COLLAGE = [
  {
    src: SON_KUL,
    title: 'Сон-Куль',
    caption: 'Юрты, лошади и высокогорное озеро',
  },
  {
    src: ALA_ARCHA,
    title: 'Ала-Арча',
    caption: 'Горы, реки и тропы у столицы',
  },
  {
    src: OSH,
    title: 'Ош · Сулейман-Тоо',
    caption: 'Город у подножия священной горы',
  },
]

export const DESTINATIONS = [
  {
    slug: 'issyk-kul',
    title: 'Иссык-Куль',
    tags: ['Озеро', 'Лето'],
    blurb: 'Пляжи, виды на хребты и базары вдоль берега.',
    img: HERO_IMAGE,
  },
  {
    slug: 'song-kul',
    title: 'Сон-Куль',
    tags: ['Пастбища', 'Юрты'],
    blurb: 'Номадская атмосфера и конные маршруты.',
    img: SON_KUL,
  },
  {
    slug: 'ala-archa',
    title: 'Ала-Арча',
    tags: ['Треккинг', 'Ледники'],
    blurb: 'Национальный парк в часе езды от Бишкека.',
    img: ALA_ARCHA,
  },
  {
    slug: 'osh',
    title: 'Ош',
    tags: ['История', 'Базары'],
    blurb: 'Сулейман-Тоо и вкус юга.',
    img: OSH,
  },
  {
    slug: 'arslanbob',
    title: 'Арсланбоб',
    tags: ['Лес', 'Водопады'],
    blurb: 'Ореховые рощи и горные тропы на западе.',
    img: SON_KUL,
  },
  {
    slug: 'naryn',
    title: 'Нарын · Таш-Рабат',
    tags: ['Караван-сарай', 'Степь'],
    blurb: 'Каменная крепость и широкие долины.',
    img: ALA_ARCHA,
  },
]

export const REGISTRATION_BG = HERO_IMAGE
