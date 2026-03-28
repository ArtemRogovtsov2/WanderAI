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

export interface TourItem {
  id: string
  slug: string
  title: string
  shortDescription: string
  /** Полный маршрут по дням */
  itinerary: TourDayPlan[]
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
}
