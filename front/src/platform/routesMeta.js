/**
 * Иерархия URL платформы туров (документация в коде).
 * React Router: см. App.jsx
 */
export const PLATFORM_ROUTES = {
  home: { path: '/', label: 'Главная' },
  catalog: { path: '/catalog', label: 'Каталог туров' },
  tourDetail: { path: '/tours/:slug', label: 'Карточка тура' },
  organizersLanding: { path: '/organizers', label: 'Организаторам' },
  organizerDashboard: { path: '/organizer', label: 'Кабинет организатора' },
  organizerTourNew: { path: '/organizer/tours/new', label: 'Создать тур' },
  organizerPlan: { path: '/organizer/plan', label: 'Тариф организатора' },
  organizerMap: { path: '/organizer/map', label: 'Карта КР' },
  safeDeal: { path: '/safe-deal', label: 'Как устроена сделка' },
  organizerPublic: { path: '/orgs/:slug', label: 'Профиль организатора' },
  match: { path: '/match', label: 'ИИ-подбор' },
  favorites: { path: '/favorites', label: 'Избранное' },
  help: { path: '/help', label: 'Помощь / FAQ' },
  contacts: { path: '/contacts', label: 'Контакты' },
  legal: { path: '/legal/:docId', label: 'Юридические документы' },
  profile: { path: '/profile', label: 'Профиль' },
}
