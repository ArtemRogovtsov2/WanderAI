/** SEO-заголовки и описания (RU). Подключайте через DocumentTitle + meta при необходимости. */

export const SEO_HOME = {
  title: 'WanderAI — туры по Кыргызстану и ИИ-подбор | Горящие туры',
  description:
    'Платформа туров по Кыргызстану: горящие туры от проверенных организаторов, подбор в ИИ-чате по бюджету и длительности. Комиссия с организаторов — прозрачные условия.',
}

export function seoTourDetail(tourTitle, regionHint) {
  return {
    title: `${tourTitle} — тур по Кыргызстану | WanderAI`,
    description: `Карточка тура: ${tourTitle}. Цены в сомах, длительность, питание и включённые услуги. Бронирование и связь с организатором на WanderAI.${regionHint ? ` Регион: ${regionHint}.` : ''}`,
  }
}

export const SEO_CATALOG = {
  title: 'Каталог туров по Кыргызстану | WanderAI',
  description: 'Все туры платформы: горы, озёра, юрты, семейные и активные маршруты. Фильтруйте по дням и тегам.',
}

export const SEO_ORGANIZERS = {
  title: 'Организаторам туров — WanderAI: комиссия, ИИ, размещение',
  description:
    'Размещайте туры по Кыргызстану на WanderAI. ИИ поможет с маршрутом и карточкой. Комиссия 5–10% или фикс от публикации — условия на странице.',
}

export const SEO_HELP = {
  title: 'Помощь и FAQ | WanderAI',
  description: 'Как подобрать тур через ИИ, как зарегистрироваться организатором, комиссии и безопасность сделок.',
}

export const SEO_CONTACTS = {
  title: 'Контакты WanderAI',
  description: 'Связь с платформой туров WanderAI по Кыргызстану: почта, телефон, мессенджеры.',
}

export const SEO_ORGANIZER_DASHBOARD = {
  title: 'Кабинет организатора | WanderAI',
  description: 'Ваши туры на платформе WanderAI и ИИ-помощник для оформления маршрутов.',
}

export const SEO_ORGANIZER_AI = {
  title: 'ИИ-помощник для организатора | WanderAI',
  description: 'Платный ИИ-чат: маршрут день за днём, ориентир цены, тексты карточки тура.',
}
