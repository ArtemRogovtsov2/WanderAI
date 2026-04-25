/**
 * Типы данных платформы туров по Кыргызстану (TourItem, Organizer).
 * Используйте в сервисах, моках и при интеграции с API.
 */

export type UserRole = 'traveler' | 'organizer'

/** Включение питания в стоимость */
export type TourNutrition =
  | 'included_full'
  | 'included_breakfast'
  | 'partial'
  | 'not_included'
  | string

export type PriceModel = 'per_person' | 'per_group' | 'mixed'

export interface TourDayPlan {
  day: number
  title: string
  description: string
}

/** Тип остановки на дорожном маршруте (ИИ / ручной ввод организатора) */
export type TourRoadStopType =
  | 'food'
  | 'toilet'
  | 'photo'
  | 'rest'
  | 'waypoint'
  | 'fuel'
  | 'lodging'

export interface TourRoadStop {
  /** Порядок в списке (1-based) */
  order: number
  /** Название или ориентир */
  name: string
  lat?: number
  lng?: number
  /** Время прибытия, локальное (строка HH:MM) */
  arrivalTime?: string
  /** Время выезда */
  departureTime?: string
  stopType: TourRoadStopType
  /** Краткий комментарий для гостей */
  comment?: string
  /** Минуты в пути от предыдущей точки (0 для старта) */
  legMinutesFromPrevious?: number
  /** Для многодневного маршрута: номер дня (1-based), если задано */
  dayIndex?: number
}

/** Ночёвка в многодневном сегменте */
export interface TourRoadOvernight {
  name: string
  lat?: number
  lng?: number
  comment?: string
}

/** Один день / сегмент дорожного маршрута */
export interface TourRoadLeg {
  day: number
  title?: string
  summary?: string
  overnight?: TourRoadOvernight
  stops: TourRoadStop[]
}

/** Детальный маршрут по дороге между пунктами (платный ИИ для организаторов) */
export interface TourRoadRoute {
  summary?: string
  /** Суммарное время в пути (мин), без длительности остановок */
  totalTravelMinutes?: number
  /**
   * Плоский список остановок (однодневный или склейка для обратной совместимости).
   * Если задано `legs`, дублирует все остановки по порядку.
   */
  stops: TourRoadStop[]
  /** Многодневный маршрут: дни, ночёвки, остановки по сегментам */
  legs?: TourRoadLeg[]
}

export interface TourItem {
  id: string
  slug: string
  title: string
  shortDescription: string
  /** Полный маршрут по дням */
  itinerary: TourDayPlan[]
  /** Дорожный маршрут с остановками (кафе, туалет, фото и т.д.) — опционально */
  roadRoute?: TourRoadRoute
  /** KGS */
  priceFrom: number
  priceModel: PriceModel
  /** Макс. группа или null если не задано */
  groupSizeMax?: number
  /** Мин. размер группы (публикации организатора) */
  groupSizeMin?: number
  /** Город выезда (напр. Бишкек) */
  departureFrom?: string
  durationDays: number
  nutrition: TourNutrition
  nutritionNote?: string
  includedServices: string[]
  /** URL обложки и галерея */
  coverImage: string
  gallery: string[]
  organizerId: string
  /** Email владельца при публикации из кабинета (localStorage) */
  organizerOwnerEmail?: string
  /** Снимок контактов для туров без записи в SEED_ORGANIZERS */
  organizerSnapshot?: {
    companyName: string
    email: string
    phone?: string
    description?: string
  }
  /** Даты старта (ISO) или текст «по запросу» */
  startDates: string[]
  startDatesNote?: string
  /** Теги для фильтра и ИИ */
  tags: string[]
  isHot: boolean
  /** Платное продвижение в выдаче (MVP: флаг + сортировка) */
  isPromoted?: boolean
  /** Регионы КР */
  regions: string[]
  createdAt: string
  updatedAt: string
}

export interface OrganizerLegalDraft {
  /** ИНН, ОГНН и т.п. — опционально на старте */
  taxId?: string
  registrationNumber?: string
  legalAddress?: string
}

export interface OrganizerProfile {
  id: string
  /** URL-сегмент публичной страницы: /orgs/:slug */
  slug: string
  companyName: string
  description: string
  /** Кратко об отношении к клиентам / качестве сервиса (для карточек) */
  serviceQuality: string
  /** Средняя оценка 1–5 */
  ratingAverage: number
  reviewsCount?: number
  email: string
  phone: string
  messengers?: string
  legal?: OrganizerLegalDraft
  /** Публикация туров на платформе */
  commissionAcceptedAt?: string
}

export interface TravelerPreferences {
  activeTravel?: boolean
  familyTravel?: boolean
  budgetLevel?: 'economy' | 'standard' | 'comfort' | 'premium'
}

export interface StoredAuthUser {
  name: string
  email: string
  role: UserRole
  /** Data URL JPEG/PNG/WebP, локально (демо) */
  avatarUrl?: string
  phone?: string
  age?: number
  nationality?: string
  travelerPreferences?: TravelerPreferences
  organizer?: Pick<OrganizerProfile, 'companyName' | 'description' | 'phone' | 'messengers'> & {
    contactEmail?: string
  }
  /** Платный доступ к генерации дорожных маршрутов ИИ (демо: включается в кабинете) */
  organizerAiRoutePaid?: boolean
}

/** Отзыв на тур (локально, до подключения API) */
export interface TourReview {
  id: string
  tourSlug: string
  authorEmail: string
  authorName: string
  rating: 1 | 2 | 3 | 4 | 5
  text: string
  createdAt: string
}

/** Статус сделки в чате брони (для воронки и будущей CPA) */
export type DealStatus = 'pending' | 'confirmed' | 'cancelled'

export type BookingMessageRole = 'traveler' | 'organizer' | 'system'

export interface BookingChatMessage {
  id: string
  from: BookingMessageRole
  text: string
  at: string
}

/** Диалог бронирования / чат с организатором */
export interface BookingThread {
  id: string
  tourSlug: string
  tourTitle: string
  organizerId: string
  /** Email для сопоставления с организатором (владелец тура или контакт из сида) */
  organizerEmail: string
  travelerEmail: string
  travelerName: string
  messages: BookingChatMessage[]
  /** Организатор отметил, что тур завершён — путешественник может оставить отзыв */
  tourCompleted?: boolean
  /** Согласование брони: ожидание / подтверждён / отменён */
  dealStatus?: DealStatus
  /** Ориентир суммы (сом), согласованный путешественником при заявке */
  quotedAmountKgs?: number
  /** Число путешественников в заявке */
  travelersCount?: number
  createdAt: string
  updatedAt: string
}
