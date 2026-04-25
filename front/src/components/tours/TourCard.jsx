import { Link } from 'react-router-dom'
import { useI18n } from '../../context/I18nContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useFavorites } from '../../context/FavoritesContext.jsx'
import { resolveTourOrganizer } from '../../data/toursSeed.js'
import StarRating from '../organizers/StarRating.jsx'

function NutritionIcon({ nutrition, label }) {
  const food =
    nutrition === 'included_full' || nutrition === 'included_breakfast' || nutrition === 'partial'
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/60 px-2 py-0.5 text-[11px] text-slate-400"
      title={label}
    >
      <span aria-hidden>{food ? '🍽️' : '—'}</span>
      {label}
    </span>
  )
}

/**
 * @param {{ tour: import('../../types/tourTypes').TourItem, matchMeta?: { quality: string, label: string } }} props
 */
export default function TourCard({ tour, matchMeta }) {
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()
  const { toggle, has } = useFavorites()
  const tc = t.tourCard
  const showFavorite = isLoggedIn && user?.role === 'traveler'
  const org = resolveTourOrganizer(tour)
  const nutLabel =
    tour.nutrition === 'included_full'
      ? tc.nutritionFull
      : tour.nutrition === 'included_breakfast'
        ? tc.nutritionBreakfast
        : tour.nutrition === 'partial'
          ? tc.nutritionPartial
          : tour.nutrition === 'not_included'
            ? tc.nutritionNone
            : tour.nutritionNote || tc.nutritionOther

  const priceLabel =
    tour.priceModel === 'per_group'
      ? `${tour.priceFrom.toLocaleString('ru-RU')} ${tc.currency} · ${tc.perGroup}`
      : `${tour.priceFrom.toLocaleString('ru-RU')} ${tc.currency} · ${tc.perPerson}`

  const nameEl =
    org?.slug != null ? (
      <Link to={`/orgs/${org.slug}`} className="font-medium text-indigo-200 hover:text-indigo-100 hover:underline">
        {org.companyName}
      </Link>
    ) : org ? (
      <span className="font-medium text-slate-200">{org.companyName}</span>
    ) : null

  const day1 = tour.itinerary?.[0]
  const regionLine = tour.regions?.length ? tour.regions.slice(0, 3).join(' · ') : ''
  const extraTagCount = Math.max(0, (tour.tags?.length || 0) - 2)

  return (
    <article className="group/tour wa-card-tour">
      <div className="relative h-44 shrink-0 overflow-hidden bg-slate-800 sm:h-auto sm:aspect-[16/10] sm:max-h-none">
        {tour.coverImage ? (
          <img src={tour.coverImage} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : null}
        <div className="absolute left-3 top-3 z-[1] flex max-w-[calc(100%-5rem)] flex-wrap gap-2">
          {tour.isHot ? (
            <span className="rounded-full bg-orange-500/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
              {tc.hot}
            </span>
          ) : null}
          {tour.isPromoted ? (
            <span className="rounded-full border border-violet-400/40 bg-violet-600/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-violet-50 shadow">
              {tc.promoted}
            </span>
          ) : null}
        </div>
        {showFavorite ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              toggle(tour.slug)
            }}
            className="absolute right-3 top-3 z-[1] flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-slate-950/70 text-lg text-rose-300 backdrop-blur-sm transition hover:bg-slate-900/90"
            aria-label={has(tour.slug) ? tc.favoriteRemove : tc.favoriteAdd}
            title={has(tour.slug) ? tc.favoriteRemove : tc.favoriteAdd}
          >
            {has(tour.slug) ? '♥' : '♡'}
          </button>
        ) : null}

        {/* Десктоп: при наведении — день 1 и доп. теги */}
        <div
          className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent opacity-0 transition-opacity duration-200 md:block md:group-hover/tour:opacity-100"
          aria-hidden
        >
          <div className="absolute inset-x-0 bottom-0 p-4 pt-12">
            {day1 ? (
              <>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-300/95">{tc.hoverRouteTitle}</p>
                <p className="mt-1 line-clamp-2 text-sm font-medium text-white">{day1.title}</p>
                {day1.description ? (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">{day1.description}</p>
                ) : null}
              </>
            ) : null}
            {extraTagCount > 0 ? (
              <p className="mt-2 text-[11px] text-slate-400">
                +{extraTagCount} {tc.moreTags}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-5">
        {matchMeta ? (
          <p className="mb-2 inline-flex w-fit rounded-full border border-teal-500/35 bg-teal-950/40 px-2.5 py-1 text-[11px] font-semibold text-teal-200/95">
            {matchMeta.label}
          </p>
        ) : null}
        <h3 className="font-display text-lg font-semibold leading-snug text-white">{tour.title}</h3>
        {regionLine ? (
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            <span className="text-slate-500">{tc.region}: </span>
            <span className="text-slate-300">{regionLine}</span>
          </p>
        ) : null}
        <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-400">{tour.shortDescription}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/60 px-2 py-0.5 text-[11px] text-slate-400">
            <span aria-hidden>📅</span>
            {tour.durationDays} {tc.days}
          </span>
          <NutritionIcon nutrition={tour.nutrition} label={nutLabel} />
          {tour.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="rounded-full border border-slate-600/80 px-2 py-0.5 text-[11px] text-slate-500">
              {tag}
            </span>
          ))}
        </div>

        <p className="mt-5 text-lg font-bold text-teal-300/95">{priceLabel}</p>

        {org ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-slate-950/55 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{tc.organizerTour}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              {nameEl}
              {org.ratingAverage != null ? (
                <StarRating value={org.ratingAverage} showNumeric size="sm" />
              ) : (
                <span className="text-[11px] text-slate-500">{tc.organizerNoRating}</span>
              )}
            </div>
            {org.serviceQuality && org.isPlatform ? (
              <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{org.serviceQuality}</p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto pt-5">
          <Link to={`/tours/${tour.slug}`} className="wa-btn-primary w-full text-center">
            {tc.book}
          </Link>
          <Link
            to={`/tours/${tour.slug}`}
            className="mt-2 block text-center text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-300 hover:underline"
          >
            {tc.details}
          </Link>
          {showFavorite ? (
            <Link
              to={`/tours/${tour.slug}`}
              className="mt-2 block text-center text-xs font-medium text-indigo-300/90 hover:text-indigo-200 hover:underline"
            >
              {tc.askOrganizer}
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  )
}
