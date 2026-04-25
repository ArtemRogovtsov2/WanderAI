import { DESTINATION_IMAGES } from '../components/planner/plannerMedia.js'

const img = {
  issyk: DESTINATION_IMAGES.issyk_kul,
  song: DESTINATION_IMAGES.song_kul,
  archa: DESTINATION_IMAGES.ala_archa,
  osh: DESTINATION_IMAGES.osh,
  arslan: DESTINATION_IMAGES.arslanbob,
  naryn: DESTINATION_IMAGES.naryn,
}

/** @type {import('../types/tourTypes').OrganizerProfile[]} */
export const SEED_ORGANIZERS = [
  {
    id: 'org-nomad-sky',
    slug: 'nomadsky-travel',
    companyName: 'NomadSky Travel',
    description: 'Горные и юртовые маршруты, малые группы, гибкое планирование.',
    serviceQuality: 'Отличное сопровождение, быстро отвечает в мессенджерах, гибко подстраивается под запросы клиентов.',
    ratingAverage: 4.8,
    reviewsCount: 214,
    email: 'hello@nomadsky.kg',
    phone: '+996 555 100100',
    messengers: 'WhatsApp, Telegram',
  },
  {
    id: 'org-issykkul-adventure',
    slug: 'issykkul-adventure-club',
    companyName: 'IssykKul Adventure Club',
    description: 'Озеро Иссык-Куль, активные и спокойные программы у воды.',
    serviceQuality: 'Сильные горные маршруты, внимательные гиды, хорошая организация транспорта.',
    ratingAverage: 4.6,
    reviewsCount: 178,
    email: 'info@ikadventure.kg',
    phone: '+996 555 100200',
    messengers: 'Telegram',
  },
  {
    id: 'org-silk-road-harmony',
    slug: 'silk-road-harmony',
    companyName: 'Silk Road Harmony',
    description: 'Семейные и культурные туры по югу и Нарыну.',
    serviceQuality: 'Комфортные туры для семей, спокойный темп, хорошо продуманное питание и размещение.',
    ratingAverage: 4.3,
    reviewsCount: 96,
    email: 'tours@silkroadharmony.kg',
    phone: '+996 555 100300',
  },
  {
    id: 'org-ala-too-expedition',
    slug: 'ala-too-expedition',
    companyName: 'Ala-Too Expedition',
    description: 'Треккинг, ледники и премиальные горные выходы из Бишкека.',
    serviceQuality: 'Премиальные туры, индивидуальный подход, детальное сопровождение от аэропорта до возвращения.',
    ratingAverage: 4.9,
    reviewsCount: 156,
    email: 'expedition@alatoo.kg',
    phone: '+996 555 100400',
    messengers: 'WhatsApp',
  },
  {
    id: 'org-kyrgyz-nomads',
    slug: 'kyrgyznomads-tours',
    companyName: 'KyrgyzNomads Tours',
    description: 'Доступные маршруты, локальные гиды, культура кочевников.',
    serviceQuality: 'Бюджетные туры, дружелюбные гиды, акцент на локальный опыт и культуру.',
    ratingAverage: 4.2,
    reviewsCount: 203,
    email: 'hello@kyrgyznomads.kg',
    phone: '+996 555 100500',
    messengers: 'WhatsApp, Telegram',
  },
]

/** @type {import('../types/tourTypes').TourItem[]} */
export const SEED_TOURS = [
  {
    id: 'tour-1',
    slug: 'son-kul-yurty-3-dnya',
    title: 'Сон-Куль: юрты и jailoo, 3 дня',
    shortDescription: 'Высокогорное озеро, ночёвки в юртах, конные прогулки.',
    itinerary: [
      {
        day: 1,
        title: 'Бишкек — Кочкор — Сон-Куль',
        description: 'Трансфер через перевал, заселение в юрточный лагерь, ужин.',
      },
      {
        day: 2,
        title: 'Сон-Куль',
        description: 'Конная прогулка, знакомство с кочевой культурой, обед в юрте.',
      },
      {
        day: 3,
        title: 'Возвращение в Бишкек',
        description: 'Выезд после завтрака, остановка у озера для фото.',
      },
    ],
    priceFrom: 18500,
    priceModel: 'per_person',
    groupSizeMax: 10,
    departureFrom: 'Бишкек',
    durationDays: 3,
    nutrition: 'included_full',
    nutritionNote: 'Завтраки, обеды и ужины в юртах (меню традиционное).',
    includedServices: ['Трансфер', 'Проживание в юрте', 'Гид', 'Питание 3 раза', 'Конная прогулка'],
    coverImage: img.song,
    gallery: [img.song, img.naryn].filter(Boolean),
    organizerId: 'org-nomad-sky',
    startDates: ['2026-04-12', '2026-05-03', '2026-06-14'],
    tags: ['юрты', 'горы', 'активный', 'семейный'],
    isHot: true,
    isPromoted: true,
    regions: ['Нарынская область'],
    createdAt: '2026-01-10',
    updatedAt: '2026-03-20',
  },
  {
    id: 'tour-2',
    slug: 'issykkul-plyazh-4-dnya',
    title: 'Иссык-Куль: пляж и виды, 4 дня',
    shortDescription: 'Спокойный отдых у озера, экскурсии по берегу.',
    itinerary: [
      { day: 1, title: 'Прибытие', description: 'Трансфер из аэропорта, размещение у озера.' },
      { day: 2, title: 'Северное побережье', description: 'Обзорная по берегу, купание, ужин в кафе.' },
      { day: 3, title: 'Свободный день', description: 'Опционально: конные прогулки или чаны (за доплату).' },
      { day: 4, title: 'Выезд', description: 'Трансфер в аэропорт или Бишкек.' },
    ],
    priceFrom: 22000,
    priceModel: 'per_person',
    departureFrom: 'Бишкек',
    durationDays: 4,
    nutrition: 'included_breakfast',
    nutritionNote: 'Завтраки включены; обеды и ужины — самостоятельно или по меню отеля.',
    includedServices: ['Трансфер', 'Проживание 3 ночи', 'Завтраки', 'Страховка путешественника'],
    coverImage: img.issyk,
    gallery: [img.issyk, img.osh].filter(Boolean),
    organizerId: 'org-issykkul-adventure',
    startDates: ['2026-06-01', '2026-07-15'],
    startDatesNote: 'Дополнительные заезды по запросу.',
    tags: ['озеро', 'семейный', 'релакс'],
    isHot: true,
    regions: ['Иссык-Кульская область'],
    createdAt: '2026-02-01',
    updatedAt: '2026-03-22',
  },
  {
    id: 'tour-3',
    slug: 'ala-archa-lednik-2-dnya',
    title: 'Ала-Арча: треккинг к леднику, 2 дня',
    shortDescription: 'Компактный горный выход из Бишкека с ночёвкой.',
    itinerary: [
      {
        day: 1,
        title: 'Парк Ала-Арча',
        description: 'Переход к зоне ночёвки, вечер у костра.',
      },
      {
        day: 2,
        title: 'Треккинг и возврат',
        description: 'Выход к ледниковой зоне (по погоде), возвращение в Бишкек.',
      },
    ],
    priceFrom: 12800,
    priceModel: 'per_person',
    groupSizeMax: 8,
    departureFrom: 'Бишкек',
    durationDays: 2,
    nutrition: 'partial',
    nutritionNote: 'Обеды сухпаёк; ужин и завтрак в гостевом доме/лагере.',
    includedServices: ['Трансфер из Бишкека', 'Гид-инструктор', 'Проживание', 'Групповое снаряжение базовое'],
    coverImage: img.archa,
    gallery: [img.archa].filter(Boolean),
    organizerId: 'org-ala-too-expedition',
    startDates: [],
    startDatesNote: 'По выходным, апрель–октябрь.',
    tags: ['треккинг', 'активный', 'горы'],
    isHot: true,
    regions: ['Чуйская область'],
    createdAt: '2026-01-20',
    updatedAt: '2026-03-15',
  },
  {
    id: 'tour-4',
    slug: 'naryn-tash-rabat-5-dney',
    title: 'Нарын и Таш-Рабат, 5 дней',
    shortDescription: 'Степь, караван-сарай, ночёвки в гостевых домах.',
    itinerary: [
      { day: 1, title: 'Бишкек — Нарын', description: 'Дорога с остановками, ночь в Нарыне.' },
      { day: 2, title: 'Таш-Рабат', description: 'Экскурсия по караван-сараю, ночь поблизости.' },
      { day: 3, title: 'Сон-Куль или долина', description: 'По сезону — короткий выезд на jailoo.' },
      { day: 4, title: 'Обратно к Нарыну', description: 'Прогулки, общение с местными.' },
      { day: 5, title: 'Возврат в Бишкек', description: 'Трансфер в столицу.' },
    ],
    priceFrom: 42000,
    priceModel: 'per_person',
    departureFrom: 'Бишкек',
    durationDays: 5,
    nutrition: 'included_breakfast',
    nutritionNote: 'Завтраки включены; остальное — по маршруту в кафе/гостевых.',
    includedServices: ['Трансфер', 'Проживание', 'Вход в Таш-Рабат', 'Гид', 'Страховка'],
    coverImage: img.naryn,
    gallery: [img.naryn, img.song].filter(Boolean),
    organizerId: 'org-silk-road-harmony',
    startDates: ['2026-05-20'],
    tags: ['история', 'степь', 'караван-сарай', 'семейный'],
    isHot: false,
    regions: ['Нарынская область'],
    createdAt: '2025-12-01',
    updatedAt: '2026-03-01',
  },
  {
    id: 'tour-5',
    slug: 'arslanbob-vodopady-3-dnya',
    title: 'Арсланбоб: лес и водопады, 3 дня',
    shortDescription: 'Пешие маршруты по ореховой роще, каскады.',
    itinerary: [
      { day: 1, title: 'Перелёт/дорога на юг', description: 'Встреча, размещение в гостевом доме.' },
      { day: 2, title: 'Водопады', description: 'Полный день треккинга с гидом.' },
      { day: 3, title: 'Выезд', description: 'Трансфер в Ош или аэропорт.' },
    ],
    priceFrom: 19500,
    priceModel: 'per_person',
    departureFrom: 'Ош',
    durationDays: 3,
    nutrition: 'included_full',
    includedServices: ['Трансфер', 'Проживание', 'Гид', 'Питание полный пансион', 'Вода на маршруте'],
    coverImage: img.arslan,
    gallery: [img.arslan, img.osh].filter(Boolean),
    organizerId: 'org-kyrgyz-nomads',
    startDates: ['2026-04-05', '2026-09-10'],
    tags: ['лес', 'водопады', 'активный'],
    isHot: true,
    regions: ['Джалал-Абадская область'],
    createdAt: '2026-02-15',
    updatedAt: '2026-03-18',
  },
]

export function getTourBySlug(slug) {
  return SEED_TOURS.find((t) => t.slug === slug) ?? null
}

export function getOrganizerById(id) {
  return SEED_ORGANIZERS.find((o) => o.id === id) ?? null
}

export function getOrganizerBySlug(slug) {
  return SEED_ORGANIZERS.find((o) => o.slug === slug) ?? null
}

export function getToursByOrganizerId(organizerId) {
  return SEED_TOURS.filter((t) => t.organizerId === organizerId)
}

/**
 * Объединённое представление организатора для карточки и страницы тура.
 * @param {import('../types/tourTypes').TourItem} tour
 */
/** Email и id для чата/брони (владелец публикации или контакт из сида) */
export function getOrganizerContactForTour(tour, org) {
  if (!tour) return { organizerEmail: '', organizerId: '' }
  const email = String(
    tour.organizerOwnerEmail || org?.email || tour.organizerSnapshot?.email || ''
  ).trim()
  return { organizerEmail: email, organizerId: tour.organizerId || '' }
}

export function resolveTourOrganizer(tour) {
  if (!tour) return null
  const seed = getOrganizerById(tour.organizerId)
  if (seed) return { ...seed, isPlatform: true }
  if (tour.organizerSnapshot) {
    return {
      id: tour.organizerId,
      slug: null,
      companyName: tour.organizerSnapshot.companyName,
      description: tour.organizerSnapshot.description || '',
      serviceQuality: tour.organizerSnapshot.description || '',
      ratingAverage: null,
      reviewsCount: 0,
      email: tour.organizerSnapshot.email,
      phone: tour.organizerSnapshot.phone || '',
      isPlatform: false,
    }
  }
  return null
}

export function getHotTours() {
  return SEED_TOURS.filter((t) => t.isHot)
}
